"""Real recordings behind the everyday sounds of both games.

Footsteps, doors, digging, coins, paper, tools and voices are cut from CC0
recordings on Freesound (see SOURCES). Run it after survival_sfx.py and
somang_sfx.py, because it replaces some of their files:

    export SOUND_BUILD=/tmp/sound-build FASTMOTION=/tmp/sfx-kit/package/sounds FREESOUND=/tmp/freesound
    python3 recorded.py [survival|somang|cast] [out]

levels.json holds how loud each earlier clip sat (loudest 50 ms, A-weighted).
Every take is set to that level unless `lv` says otherwise, so new recordings
keep the balance of the mix. Cut points are in seconds of the HQ previews.
"""
import os, sys, json, subprocess
import numpy as np
import lab
from lab import SR, db
import foley as F
from scipy.signal import bilinear, lfilter, stft, istft, resample_poly

SRC = os.environ.get('FREESOUND', '/tmp/freesound')
LEVELS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'levels.json')))

# id: (author, title, preview path)
SOURCES = {
    '792077': ('HyperFoley', 'walking on stone', '792/792077_16417082'),
    '543685': ('Nox_Sound', 'Footsteps_Wood_Walk_Mono.wav', '543/543685_9250976'),
    '655366': ('21100495', 'walking in beach sand.wav', '655/655366_13723333'),
    '353799': ('monte32', 'Footsteps_6_Dirt_shoe.wav', '353/353799_5337613'),
    '521587': ('Fission9', 'Hiking Boot Footsteps on Grass', '521/521587_9395330'),
    '496420': ('Nox_Sound', 'Footsteps_Leaves_Stereo.wav', '496/496420_9250976'),
    '845904': ('Huglex', 'SmallSplashes', '845/845904_12419669'),
    '414310': ('newagesoup', 'Graham Cracker Steps', '414/414310_4067257'),
    '816018': ('qubodup', 'Footsteps w Clothes Loop', '816/816018_71257'),
    '880486': ('Patitodilluvio_', 'ceramic-cup_91', '880/880486_15920725'),
    '125958': ('Ryding', 'Wooden door open-close', '125/125958_981397'),
    '764798': ('flumpytripod', 'Creaking Old Door [Open & Close]', '764/764798_6998158'),
    '853482': ('CAT-FOX_ALEX', 'EarlyFiles-TSR-Iron Latch 1', '853/853482_17675683'),
    '553297': ('sukondi', 'Knock on Door/Wood | Knocking 3 Times on Wood.mp3', '553/553297_12361046'),
    '686796': ('perrybassin', 'hard door banging', '686/686796_11610942'),
    '573654': ('The_Frisbee_of_Peace', 'Wooden Chest Open.wav', '573/573654_6614920'),
    '756421': ('FishPlinko', 'Ceramic Lid', '756/756421_11090832'),
    '810043': ('anna_bliss', 'Breaking pot short', '810/810043_17435303'),
    '109359': ('SoundCollectah', 'wood breaking.aiff', '109/109359_1868848'),
    '875588': ('CAT-FOX_ALEX', 'Break off wood stick 4', '875/875588_17675683'),
    '596484': ('EugeneEverett', 'Planks Dropped.wav', '596/596484_10974703'),
    '567249': ('iwanPlays', 'Bricks/Stones/Rocks/Gravel Falling', '567/567249_7108319'),
    '389618': ('_stubb', 'Rock Tumble 2.wav', '389/389618_6068748'),
    '426318': ('MTJohnson', 'Rocks Falling.wav', '426/426318_8522109'),
    '568991': ('Fission9', 'Inventory Close', '568/568991_9395330'),
    '568992': ('Fission9', 'Inventory Open', '568/568992_9395330'),
    '334219': ('WasabiWielder', 'Clothes Rustling 1', '334/334219_4290188'),
    '185051': ('justeluis', 'Scroll.wav', '185/185051_3050308'),
    '550921': ('Profispiesser', 'FXSaSc FOL Workshop Search Rummage Tool Box Tools', '550/550921_6667441'),
    '754438': ('OwNathan', 'Zombie Groan 0', '754/754438_9049009'),
    '196722': ('PaulMorek', 'SZ_Zombies_06.wav', '196/196722_172194'),
    '880223': ('lad..45_', 'Zombie Moan', '880/880223_18504349'),
    '144002': ('ArriGD', 'Zombie Roar 8', '144/144002_2589543'),
    '416053': ('giddster', 'Monster scream 4', '416/416053_1738686'),
    '547209': ('MrFossy', 'Voice_AdultMale_PainGrunts_09.wav', '547/547209_129727'),
    '413186': ('micahlg', 'male_hurt9.ogg', '413/413186_8090574'),
    '276600': ('insanity54', 'body_hit.wav', '276/276600_464940'),
    '411693': ('deoking', 'punch2.wav', '411/411693_5218537'),
    '321810': ('mmasonghi', 'Blocking Arm With Hand', '321/321810_5501856'),
    '733890': ('velcronator', 'Whoosh 03', '733/733890_6703998'),
    '367182': ('GaussTheWizard', 'swing.mp3', '367/367182_5065048'),
    '877976': ('Qvantor', 'Swish Swipe Short', '877/877976_19512113'),
    '536736': ('egomassive', 'Chop.ogg', '536/536736_1415754'),
    '847818': ('ElSchorscho', 'chopping wood_medium [459]', '847/847818_16937828'),
    '850175': ('Mihacappy', 'nailing.wav', '850/850175_10594370'),
    '707864': ('L.i.Z.e.L.l.E_+', 'Hammer on Wood', '707/707864_14714586'),
    '501015': ('Crinkem', 'Leather Stress 1 (Short)', '501/501015_3544425'),
    '772532': ('yuliana_yurukova', 'Gulp - Gulp', '772/772532_16649261'),
    '235905': ('squashy555', 'Eating a Toastie.wav', '235/235905_1149179'),
    '398032': ('swordofkings128', 'Splash', '398/398032_7586736'),
    '764961': ('Christian.Combrinck', 'Flint and steel fire starter', '764/764961_15688695'),
    '237391': ('squareal', 'Match Strike 02.wav', '237/237391_1502374'),
    '563764': ('florianreichelt', 'bonfire flames sizzling', '563/563764_6253486'),
    '384918': ('Ali_6868', 'Bow Release (Bow and Arrow) 3', '384/384918_984733'),
    '205938': ('Twisted_Euphoria', 'Arrow Impact', '205/205938_3842302'),
    '364711': ('alegemaate', 'Stone dropping', '364/364711_2531187'),
    '271318': ('kd_jack', 'Scratch in cardboard or wood (aiff)', '271/271318_1560047'),
    '455758': ('kyles', 'door wood old with inlaid glass close hard rattle', '455/455758_612689'),
    '840628': ('loganzsound', 'Closeup Thunder Strike 01', '840/840628_16682330'),
    '683420': ('SholeColtis', 'Short_Thunder_Deep.wav', '683/683420_14670263'),
    '738085': ('phuonglamb', 'WindGust', '738/738085_9523513'),
    '146932': ('crashoverride6', 'Wind Gust', '146/146932_1274078'),
    '435508': ('BenjaminNelan', 'Rooster Crow 1', '435/435508_1196020'),
    '476040': ('Sheyvan', 'Rooster Call', '476/476040_3248005'),
    '171152': ('esperar', 'sheep 1', '171/171152_377731'),
    '171151': ('esperar', 'sheep 2.mp3', '171/171151_377731'),
    '349459': ('RUncELL', 'Dig wet sand-04.wav', '349/349459_3707246'),
    '349460': ('RUncELL', 'Dig wet sand-05.wav', '349/349460_3707246'),
    '119127': ('esperri', 'Book Turn Page 2.wav', '119/119127_1990695'),
    '692828': ('hollandm', 'Woodblock-soft.wav', '692/692828_5309408'),
    '742279': ('Sadiquecat', 'Ashboy34 - Temple block - Lunarlander 1969', '742/742279_5287430'),
    '776443': ('chaferwitt', 'pop out, bubble, soft bursting', '776/776443_15554717'),
    '202230': ('deraj', 'Pop sound', '202/202230_3725006'),
    '882265': ('Qvantor', 'Cartoon Plop', '882/882265_19512113'),
    '882264': ('Qvantor', 'Cork Pop', '882/882264_19512113'),
    '676457': ('NearTheAtmoshphere', 'Wooden Blocks', '676/676457_2578040'),
    '336579': ('Anthousai', 'coins - in cloth 05.wav', '336/336579_5923045'),
    '400116': ('The-Sacha-Rush', 'Natural Metal Coin Sound 5.wav', '400/400116_685248'),
    '447918': ('Breviceps', 'Shuffle cards', '447/447918_9159316'),
    '331440': ('vladikhuk', 'Unwrapping 2.wav', '331/331440_5052927'),
    '734580': ('horraceradishh', 'Single Medium-Length Wind-up', '734/734580_14078153'),
    '639429': ('LaurenPonder', 'Crystal Twinkle', '639/639429_5685306'),
    '86113': ('acrober', 'normal paint strokes_1-2.aif', '86/86113_1275447'),
    '118975': ('esperri', 'Straw Broom Sweeping Gentle.wav', '118/118975_1990695'),
    '532890': ('Bricklover', 'Watering with a Watering Can.mp3', '532/532890_8919922'),
    '861825': ('qubodup', 'Squeaky Toy 7', '861/861825_71257'),
    '628949': ('Kimskell', 'Sparrows01.wav', '628/628949_3311539'),
    '467762': ('SGAK', 'lion.wav', '467/467762_371166'),
    '527845': ('D.jones', 'Elephant Trumpets Growls.flac', '527/527845_11431915'),
    '536759': ('egomassive', 'Frog.ogg', '536/536759_1415754'),
    '442906': ('qubodup', 'Pig Oink', '442/442906_71257'),
    '269571': ('shadoWisp', 'horse neigh shortened.wav', '269/269571_4564240'),
    '448084': ('Breviceps', 'Cute Kitten Meow', '448/448084_9159316'),
    '583142': ('AntumDeluge', 'Puppy Bark', '583/583142_3403708'),
    '705839': ('Breviceps', 'Penguin Squeak', '705/705839_9159316'),
    '108519': ('bsmacbride', 'Fast Snore .wav', '108/108519_1338699'),
    '383240': ('Jofae', 'Bounce', '383/383240_6512973'),
    '497092': ('v0idation', 'FX swanee whistle up.wav', '497/497092_942821'),
}


def fetch():
    os.makedirs(SRC, exist_ok=True)
    for sid, (_, _, p) in SOURCES.items():
        path = f'{SRC}/{sid}.mp3'
        if not os.path.exists(path):
            subprocess.run(['curl', '-sS', '--retry', '3', '--max-time', '180', '-o', path,
                            f'https://cdn.freesound.org/previews/{p}-hq.mp3'], check=True)


def _aweight():
    f1, f2, f3, f4 = 20.598997, 107.65265, 737.86223, 12194.217
    num = [(2 * np.pi * f4) ** 2 * 10 ** (1.9997 / 20), 0, 0, 0, 0]
    den = np.polymul([1, 4 * np.pi * f4, (2 * np.pi * f4) ** 2], [1, 4 * np.pi * f1, (2 * np.pi * f1) ** 2])
    den = np.polymul(np.polymul(den, [1, 2 * np.pi * f3]), [1, 2 * np.pi * f2])
    return bilinear(num, den, SR)


_AB = _aweight()


def level(x):
    """Loudest 50 ms, A-weighted, in dB."""
    y = lfilter(*_AB, lab.mono(x)) ** 2
    w = int(.05 * SR)
    if len(y) <= w:
        return 10 * np.log10(y.mean() + 1e-12)
    c = np.cumsum(np.r_[0, y])
    return 10 * np.log10(((c[w:] - c[:-w]) / w).max() + 1e-12)


_CACHE = {}


def source(sid):
    if sid not in _CACHE:
        _CACHE[sid] = lab.mono(lab.load(f'{SRC}/{sid}.mp3'))
    return _CACHE[sid]


def cut(sid, t0, t1, rate=1.0, fin=.002, fout=.05, quiet=None):
    """A piece of a recording, pitched by `rate`. quiet=(a, b) names a stretch
    of bare room tone to take out of it."""
    x = source(sid)[max(0, int(t0 * SR)):int(t1 * SR)].copy()
    if quiet:
        x = denoise(x, source(sid)[int(quiet[0] * SR):int(quiet[1] * SR)])
    if rate != 1:
        x = resample_poly(x, 200, int(round(200 * rate)))
    x = x / (np.abs(x).max() + 1e-9)
    return lab.fade(x, fin, min(fout, len(x) / SR * .6))


def denoise(x, tone, over=1.6, floor=.08):
    n = 1024
    pad = np.pad(x, n)
    _, _, N = stft(tone, SR, nperseg=n)
    _, _, X = stft(pad, SR, nperseg=n)
    mag, room = np.abs(X), np.sqrt((np.abs(N) ** 2).mean(1, keepdims=True)) * over
    _, y = istft(X * np.maximum(floor, 1 - (room / (mag + 1e-9)) ** 2), SR, nperseg=n)
    return y[n:n + len(x)]


def S(*layers):
    """Mix (sound, start in seconds, gain in dB) layers."""
    n = max(int(t * SR) + len(x) for x, t, _ in layers)
    y = np.zeros(n)
    for x, t, g in layers:
        i = int(t * SR)
        y[i:i + len(x)] += lab.mono(x) * db(g)
    return y


ROOM = lab.hall_ir(.7, (.6, .5, .35, .2), .005, seed=61)
FAR = lab.hall_ir(3.2, (3.0, 2.4, 1.4, .5), .05, seed=62)
SUNNY = lab.hall_ir(1.3, (1.3, 1.0, .7, .4), .008, seed=31)
MANIFEST = {}


def write(path, x, lv=None, wet=0.0, ir=None, hpf=None, lpf=None, peak=-1.5, maxlen=None, fout=.03, stereo=False, tail=-50):
    game, kind, name = path.split('/')
    if hpf:
        x = lab.hp(x, hpf, 2)
    if lpf:
        x = lab.lp(x, lpf, 2)
    if wet:
        x = lab.reverb(lab.stereo(x), ir if ir is not None else ROOM, wet=wet, dry=1, pre_hp=150)
    if not stereo:
        x = lab.mono(x)
    x = lab.trim(x, -46, keep_head=.002, tail_db=tail)
    if maxlen and len(x) > maxlen * SR:
        x = lab.fade(x[:int(maxlen * SR)], 0, maxlen * .4)
    x = lab.fade(x, 0, fout)
    want = lv if lv is not None else LEVELS[path]
    x = x * db(want - level(x))
    if np.abs(x).max() > db(peak):
        x = lab.limit(x, peak)
    out = f'{OUT}/{kind}/{name}.mp3'
    os.makedirs(os.path.dirname(out), exist_ok=True)
    lab.encode_mp3(x, out, quality=4 if stereo else 5, channels=2 if stereo else 1)
    MANIFEST[path] = dict(sec=round(len(x) / SR, 2), want=round(float(want), 1), got=round(float(level(x)), 1), kb=round(os.path.getsize(out) / 1024, 1))


# ================================================================ 환난에서 살아남기
def survival():
    W = lambda name, x, lv=None, **k: write('survival/' + name, x, lv, **k)
    thump = lambda f, seed, sec=.16: F.thump(sec, f, seed, .8)

    # Underfoot. Each floor has several takes so a walk never ticks.
    for i, t in enumerate([(.85, 1.17), (3.38, 3.70), (4.69, 5.01), (6.55, 6.85)], 1):
        W(f'foley/stone{i}', cut('792077', *t), -27.5, hpf=70)
    for i, t in enumerate([(4.25, 4.52), (10.37, 10.60), (21.15, 21.42), (22.12, 22.40)], 1):
        W(f'foley/wood{i}', cut('543685', *t), -27.5, hpf=60)
    for i, t in enumerate([(1.06, 1.42), (3.10, 3.52), (6.38, 6.80), (7.50, 7.92)], 1):
        W(f'foley/sand{i}', cut('655366', *t, quiet=(2.45, 2.56), fout=.12), -28, hpf=120)
    for i, t in enumerate([(2.28, 2.62), (3.20, 3.54), (4.18, 4.52), (5.13, 5.47)], 1):
        W(f'foley/soil{i}', cut('353799', *t, fout=.14), -27, hpf=60, lpf=7000)
    for i, t in enumerate([(.02, .38), (1.87, 2.20), (2.64, 3.0), (3.47, 3.80)], 1):
        W(f'foley/leaves{i}', cut('496420', *t, fout=.14), -28.5, lpf=9000)
    for i, t in enumerate([(.16, .36), (.94, 1.14), (2.57, 2.77)], 1):
        W(f'foley/rain{i}', S((cut('845904', *t, rate=.86, fout=.1), 0, 0), (cut('353799', 2.28 + .9 * i, 2.56 + .9 * i), 0, -9)), -26.5, lpf=7500)
    for i, t in enumerate([(.42, .62), (2.34, 2.58), (3.45, 3.72)], 1):
        W(f'foley/shards{i}', S((cut('414310', *t), 0, 0), (cut('880486', .08 + .1 * i, .30 + .08 * i, rate=1.3 + .1 * i), .02, -7)), -23)
    # Others on the road: a clothed walker, a dragging foot, something heavy.
    for i, t in enumerate([(1.03, 1.29), (2.02, 2.26), (3.69, 3.88)], 1):
        W(f'foley/boot{i}', cut('816018', *t), -21.5, hpf=60, lpf=8000)
    W('foley/patrol', S((cut('816018', 2.02, 2.24), 0, 0), (cut('816018', 2.36, 2.50), .2, -4)), -25.5, hpf=70, lpf=6000, maxlen=.4)
    for i, t in enumerate([(3.06, 3.62), (6.36, 6.92), (9.80, 10.36)], 1):
        W(f'foley/drag{i}', S((cut('655366', *t, rate=.82, quiet=(2.45, 2.56), fin=.05, fout=.2), .05, 0), (thump(70, 900 + i), 0, -8)), -26.5, hpf=70, lpf=4200)
    for i, t in enumerate([(14.66, 15.10), (17.31, 17.75)], 1):
        W(f'foley/tread{i}', S((cut('543685', *t, rate=.8), 0, 0), (cut('353799', 4.18, 4.50, rate=.7), 0, -9), (thump(58, 910 + i, .3), 0, -4)), -25)

    # Doors, chests and things on shelves.
    opening = S((cut('125958', .33, .86), 0, 0), (cut('764798', 1.05, 1.75, fin=.12, fout=.3), .12, -11))
    W('foley/open', opening, -21.5, wet=.12, lpf=8000, maxlen=.85)
    W('sfx/door', opening, -20.5, wet=.12, lpf=8000, maxlen=.85)
    gate = S((cut('853482', .02, .62), 0, -5), (cut('764798', .90, 2.10, rate=.8, fin=.08, fout=.4), .16, 0), (thump(60, 920, .3), 1.25, -3))
    W('foley/gate', gate, -23, wet=.18, lpf=6500, maxlen=1.7)
    W('sfx/gate', gate, -23, wet=.18, lpf=6500, maxlen=1.7)
    W('foley/close', cut('125958', 1.87, 2.45, fout=.25), -23.5, wet=.12, maxlen=.7)
    W('foley/rap', cut('553297', .30, 1.05, fout=.2), -24, wet=.18, lpf=5500)
    for i, t in enumerate([(.12, .55), (1.51, 1.95), (4.33, 4.78)], 1):
        hit = S((cut('686796', *t, fout=.2), 0, 0), (cut('455758', .19, .50), .03, -13), (thump(62, 930 + i, .22), 0, -5))
        W(f'foley/bash{i}', hit, -22, wet=.1, maxlen=.55)
        if i == 1:
            W('sfx/bang', hit, -22, wet=.1, maxlen=.55)
    W('foley/chest', cut('573654', 0, 1.12, fout=.35, quiet=(1.95, 2.25)), -24.5, wet=.08, maxlen=1.05)
    W('foley/jar', cut('756421', .33, .62, rate=.86, fout=.12), -23.5, wet=.06, lpf=7500)
    W('foley/tools', cut('550921', 3.86, 4.62, quiet=(5.55, 5.72), fout=.2), -21, maxlen=.75)
    W('foley/paper', cut('185051', .12, .72, fout=.2, quiet=(1.4, 1.56)), -24.5, hpf=180)
    W('sfx/page', cut('119127', .18, .72, fout=.15), -21, hpf=200)
    W('foley/cloth', cut('568992', .12, .58, fout=.18), -24, hpf=90, lpf=7000)
    W('sfx/rustle1', cut('568991', .08, .44, fout=.14), -28, hpf=120, lpf=8000)
    W('sfx/rustle2', cut('334219', .02, .42, quiet=(.68, 1.0), fout=.15), -28, hpf=150, lpf=8000)
    W('sfx/rustle3', cut('568992', .16, .56, rate=1.15, fout=.14), -28, hpf=120, lpf=8000)
    pot = cut('810043', .75, 1.90, fout=.35)
    W('foley/glass', pot, -17.5, wet=.1, maxlen=1.15)
    W('sfx/glass', pot, -17.5, wet=.1, maxlen=1.15)
    W('foley/splinter', S((cut('109359', 1.02, 1.42, fout=.15), 0, 0), (cut('109359', .32, .40), .2, -12)), -19, wet=.12, lpf=9000)
    W('sfx/crack', S((cut('875588', .17, .40), 0, 0), (cut('875588', .0, .1), .09, -9)), -21, wet=.06)
    W('foley/pebbles', cut('389618', .05, .80, rate=1.35, fout=.25), -25, hpf=200, wet=.12, maxlen=.65)
    W('sfx/rubble', cut('426318', .15, 1.45, fout=.5, quiet=(2.6, 2.69)), -20.5, maxlen=1.25)
    W('sfx/crash', S((cut('596484', .52, 1.70, rate=.72, fout=.4), 0, 0), (cut('567249', .4, 2.6, fin=.1, fout=1.0), .15, -5), (F.thump(.4, 48, 940, 1.4), 0, -3)),
      -18, lpf=4500, wet=.45, ir=FAR, maxlen=3)

    # Hands: work, food and fire.
    W('sfx/chop', S((cut('536736', .078, .36), 0, 0), (cut('847818', 1.85, 2.02), .0, -7)), -20, wet=.08)
    W('sfx/nail', cut('850175', 2.15, 2.38), -18.5, wet=.1, hpf=90)
    W('sfx/craft', S((cut('707864', .26, .58), 0, -2), (cut('707864', .62, .96), .24, 0), (cut('850175', .57, .70), .24, -14)), -23, wet=.06, maxlen=.65)
    W('sfx/equip', S((cut('501015', .40, .72, fin=.02), 0, -2), (cut('568991', .10, .38), .06, 0)), -23, hpf=110, maxlen=.42)
    W('sfx/pick', cut('568992', .13, .36, rate=1.25, fout=.08), -23, hpf=150)
    W('sfx/drink', S((cut('772532', 2.70, 2.96), 0, 0), (cut('772532', 3.76, 4.20), .32, -1)), -20.5, hpf=230, lpf=5500, maxlen=.8)
    W('sfx/eat', S((cut('235905', .28, .64), 0, 0), (cut('235905', .88, 1.30), .42, -1)), -23, hpf=90, lpf=9000, maxlen=.9)
    W('sfx/splash', cut('398032', .11, 1.04, fout=.3), -20, maxlen=.95)
    for i, t in enumerate([(.36, .70), (.20, .90)], 1):
        W(f'sfx/dig{i}', cut(['349459', '349460'][i - 1], *t, fout=.2), -22, hpf=70, maxlen=.75)
    flint = S((cut('764961', .66, 1.0), 0, 0), (cut('764961', 1.35, 1.70), .3, -2), (cut('237391', 0, .30), .56, -2), (cut('563764', 6, 7.2, fin=.15, fout=.7), .62, -5))
    W('sfx/fire', flint, -20, hpf=70, maxlen=1.7)
    for i, t in enumerate([(8, 10.6), (21, 23.6), (35, 37.6)], 1):
        W(f'foley/embers{i}', cut('563764', *t, fin=.35, fout=.9), -31, hpf=160, fout=.6)

    # Small wooden signals: touched, refused, something found or passed.
    W('sfx/tap', cut('692828', 0, .1, rate=.92), -24)
    W('sfx/nope', S((cut('742279', 0, .2, rate=.56), 0, 0), (cut('742279', 0, .24, rate=.47), .1, -1)), -26, lpf=3500)
    W('sfx/tock', S((cut('742279', 0, .2, rate=.7), 0, -2), (cut('742279', 0, .28, rate=.93), .12, 0)), -23, wet=.12, lpf=6000)

    # Fighting. A body first, then the thing that hit it.
    W('sfx/swing1', cut('367182', .13, .44, rate=1.25, fin=.02), -18, hpf=150)
    W('sfx/swing2', cut('877976', .0, .30, fin=.01), -18, lpf=6500)
    W('sfx/swing3', cut('733890', .0, .34, rate=1.1, fout=.15), -18, hpf=150)
    body = cut('276600', .208, .60)
    W('sfx/hit1', S((body, 0, 0), (cut('321810', .075, .24), 0, -4)), -21)
    W('sfx/hit2', S((cut('276600', .208, .55, rate=1.12), 0, 0), (cut('411693', 0, .2), 0, -9)), -21, lpf=6000)
    W('sfx/hit3', S((cut('321810', .075, .30, rate=.88), 0, 0), (body, 0, -2)), -21)
    W('sfx/crit', S((body, 0, 0), (cut('321810', .04, .26, rate=.72), 0, -1), (cut('875588', .19, .34), .015, -8), (F.thump(.3, 58, 950, 1.5), 0, -2)), -19, wet=.08)
    W('sfx/shove', S((cut('321810', .07, .30, rate=.8), .01, 0), (cut('568991', .10, .36), 0, -6)), -22)
    W('foley/palm', S((cut('321810', .07, .27, rate=.85), 0, 0), (cut('568991', .12, .32), 0, -10)), -23)
    W('foley/weight', S((body, 0, 0), (cut('536736', .04, .22, rate=.8), 0, -7), (F.thump(.25, 60, 951, 1.3), 0, -3)), -21.5)
    W('sfx/bow', S((cut('384918', .06, .55, fout=.25), 0, -1), (lab.hp(F.karplus_twang(165, .5, 960, .6), 140, 2), 0, -4), (cut('877976', 0, .28, rate=1.2), .01, -12)), -18, hpf=90)
    W('sfx/drawbow', cut('501015', .38, .95, rate=1.2, fin=.05, fout=.1), -23, hpf=200, maxlen=.45)
    for i, t in enumerate([(.0, .30), (.0, .26)], 1):
        W(f'sfx/rock{i}', S((cut('364711', *t, rate=1 - .12 * (i - 1), fout=.1), 0, 0), (cut('389618', .05 + .3 * i, .32 + .3 * i, rate=1.3), .09, -11)), -20, wet=.08)
    W('sfx/arrow', cut('205938', .118, .50, fout=.15), -20, hpf=90, lpf=9000)
    for i, t in enumerate([(1.02, 1.30), (2.60, 2.94), (5.0, 5.30)], 1):
        W(f'sfx/scratch{i}', S((cut('271318', *t, rate=.85), 0, 0),), -23.5, lpf=5000, wet=.08)

    # Voices of the possessed and of the one who runs from them.
    low = dict(wet=.16, lpf=4200, hpf=70)
    W('foley/breath1', cut('754438', .14, .92, rate=.88, fin=.02, fout=.25), -24.5, **low)
    W('foley/breath2', cut('196722', 1.16, 1.84, rate=.62, fin=.03, fout=.2), -24.5, **low)
    W('foley/breath3', cut('880223', .06, 1.0, fin=.03, fout=.3), -24.5, **low)
    W('foley/moan1', cut('880223', 1.84, 4.30, rate=.95, fin=.08, fout=.7), -22.5, wet=.3, ir=FAR, lpf=3600, hpf=80, maxlen=2.8)
    W('foley/moan2', cut('754438', .13, .95, rate=.66, fin=.05, fout=.4), -22.5, wet=.3, ir=FAR, lpf=3600, hpf=80, maxlen=2.4)
    W('sfx/grab', S((cut('144002', .14, .75, rate=.95, fout=.2), .03, -1), (cut('568991', .08, .40), 0, -3), (cut('321810', .04, .22, rate=.8), 0, -6)), -22, lpf=5500, maxlen=.7)
    W('sfx/lunge', S((cut('144002', .20, .62, rate=1.12, fout=.2), 0, 0), (cut('367182', .14, .42), .05, -7)), -22.5, lpf=5500, maxlen=.5)
    W('sfx/scream', cut('416053', .05, 1.32, rate=.9, fout=.4), -18, hpf=250, lpf=3200, wet=.7, ir=FAR, maxlen=2.8)
    W('sfx/hurt1', S((cut('547209', 0, .27, rate=.94), .02, 0), (body, 0, -6)), -18.5, lpf=7000)
    W('sfx/hurt2', S((cut('413186', 0, .30), .02, 0), (body, 0, -6)), -18.5, lpf=7000)

    # Weather, and the farm at daybreak.
    W('sfx/thunder1', S((cut('840628', .25, 6.5, fin=.01, fout=3.0), 0, 0),), -17.5, lpf=6500, maxlen=6, fout=1.5)
    W('sfx/thunder2', S((cut('683420', .2, 6.2, rate=1.25, fin=.05, fout=2.2), 0, 0), (cut('840628', 2.4, 6.5, fin=.4, fout=2.5), .2, -1)), -20, lpf=5000, hpf=45, maxlen=5.2, fout=1.2)
    W('sfx/gust1', cut('738085', .1, 2.6, fin=.4, fout=1.0), -25, hpf=70, maxlen=2.6)
    W('sfx/gust2', cut('146932', .5, 4.2, rate=1.2, fin=.6, fout=1.4), -25, hpf=70, maxlen=3)
    W('sfx/shutter', cut('455758', 3.86, 4.66, rate=.92, fout=.3), -26, wet=.14, lpf=6000, maxlen=.8)
    W('sfx/bleat1', cut('171152', .04, .60, fout=.1), -19, wet=.1, lpf=8000)
    W('sfx/bleat2', cut('171151', .12, .98, fout=.12), -19, wet=.1, lpf=8000)
    W('foley/rooster1', cut('435508', .18, 1.80, fout=.15), -19, wet=.45, ir=FAR, lpf=4200, hpf=350, maxlen=3)
    W('foley/rooster2', cut('476040', .14, 1.42, fout=.15), -19, wet=.45, ir=FAR, lpf=4200, hpf=350, maxlen=3)


# ================================================================ 드림이의 소망의 마을
def somang():
    ns = lab.note_sample
    GLOCK, CELESTA, KALIMBA, HARP = 9, 8, 108, 46
    W = lambda name, x, lv=None, **k: write('somang/sfx/' + name, x, lv, **k)
    bright = dict(wet=.1, ir=SUNNY)

    # Match-three: rounder pops, wooden slides, a hollow "no".
    W('pop1', S((cut('882265', 0, .17), 0, 0), (cut('776443', .138, .20), 0, -9)), -21.5)
    W('pop2', S((cut('202230', .185, .33), 0, 0),), -21.5)
    W('pop3', S((cut('882265', 0, .16, rate=1.22), 0, 0), (cut('776443', .138, .20, rate=1.2), 0, -7)), -21.5)
    W('pop4', S((cut('202230', .185, .32, rate=1.18), 0, 0),), -21.5)
    W('tap', S((cut('692828', 0, .12, rate=1.1), 0, 0), (cut('882265', 0, .12, rate=1.4), 0, -9)), -23.5)
    W('swap', S((cut('676457', .055, .125), 0, -2), (cut('676457', .125, .195), .07, -5), (ns(KALIMBA, 79, .12, 60, tail=.5), .015, -8)), -20, wet=.05, ir=SUNNY)
    W('invalid', S((cut('742279', 0, .22, rate=.62), 0, 0), (cut('742279', 0, .26, rate=.5), .11, -1)), -23.5, lpf=5000)
    W('cards', cut('447918', .02, .62), -20.5, lpf=9000)

    # Money, paper and presents.
    W('sale', S((cut('336579', 0, .28), 0, -3), (cut('400116', .66, 1.02), .05, -6), (ns(GLOCK, 81, .2, 74, tail=.8), .04, -3), (ns(GLOCK, 88, .3, 66, tail=.8), .12, -4)), -19.5, **bright)
    W('page', cut('119127', .18, .72, fout=.15), -21.5, hpf=220)
    chime = lambda notes, step=.07, prog=GLOCK: ns(prog, [(i * step, n, .3, 84) for i, n in enumerate(notes)], tail=1.1)
    W('gift', S((cut('331440', .42, .86, fout=.15), 0, -5), (cut('882264', 0, .16), .36, 0), (cut('639429', .2, 1.7, fout=.8), .40, -9), (chime([76, 79, 84, 88]), .42, -5)),
      -18, stereo=True, maxlen=2.2, **bright)
    W('draw', S((cut('734580', .82, 1.75, quiet=(2.3, 3.0)), 0, -6), (cut('882264', 0, .16), .98, 0), (cut('639429', .2, 2.0, fout=1.0), 1.02, -8), (chime([72, 76, 79, 84, 88, 91], .06), 1.04, -4)),
      -16.5, stereo=True, maxlen=3, **bright)
    W('twinkle', S((cut('639429', .2, 1.6, fout=.8), 0, -3), (chime([84, 88, 91], .06, CELESTA), .02, -4)), -20, stereo=True, maxlen=1.6, **bright)

    # Village chores. Three strokes, then green comes up.
    for i, t in enumerate([(.26, .56), (.62, .92), (1.38, 1.68)], 1):
        W(f'knock{i}', S((cut('707864', *t), 0, 0), (cut('676457', .055, .12), 0, -9)), -21, wet=.06, ir=SUNNY)
    for i, t in enumerate([(.36, .70), (.22, .80)], 1):
        W(f'dig{i}', cut(['349459', '349460'][i - 1], *t, rate=1.12, fout=.2), -22, hpf=90)
    for i, t in enumerate([(.17, .56), (.99, 1.40)], 1):
        W(f'sweep{i}', cut('118975', *t, fin=.02, fout=.15), -23.5, hpf=300, lpf=9000)
    for i, t in enumerate([(0, .28), (1.87, 2.18)], 1):
        W(f'snip{i}', S((cut('875588', .17, .32, rate=1.2), 0, 0), (cut('496420', *t, fout=.12), .02, -4)), -22.5)
    for i, r in enumerate([1.05, .92], 1):
        W(f'stone{i}', S((cut('364711', 0, .26, rate=r, fout=.1), 0, 0), (cut('389618', .05 + .3 * i, .30 + .3 * i, rate=1.4), .08, -10)), -22)
    W('water', cut('532890', 3.0, 4.15, fin=.12, fout=.5), -23, hpf=200, lpf=9000, maxlen=1.2)
    W('sprout', S((cut('496420', 2.66, 2.96, fout=.15), 0, -8), (cut('882265', 0, .16, rate=1.3), .05, -4), (chime([72, 76, 79, 84], .055, KALIMBA), .06, 0), (cut('639429', .25, 1.3, fout=.7), .2, -11)),
      -17.5, stereo=True, maxlen=1.8, **bright)
    knocks = [(cut('707864', *t), k * .17, -3 - k % 2) for k, t in enumerate([(.26, .56), (.62, .92), (1.02, 1.32)])]
    W('build', S(*knocks, (chime([67, 72, 76, 79, 84], .075, GLOCK), .55, -3), (ns(HARP, [(i * .05, n, .8, 80) for i, n in enumerate([60, 64, 67, 72, 76, 79])], tail=1.6), .53, -2),
                 (cut('639429', .2, 2.0, fout=1.0), .85, -10)), -15.5, stereo=True, maxlen=3, wet=.14, ir=SUNNY)
    W('brush', S((cut('86113', 1.88, 2.12, fout=.08), 0, 0), (cut('86113', 2.34, 2.64, fout=.1), .2, -1)), -22, hpf=250, lpf=9000)
    W('mallet', S((cut('707864', 1.02, 1.32, rate=.9), 0, 0), (cut('882265', 0, .17, rate=.8), .01, -3)), -18.5, wet=.06, ir=SUNNY)
    W('clock', S(*[(cut('692828', 0, .1, rate=r), t, g) for t, r, g in ((0, 1.35, 0), (.13, 1.1, -1), (.26, 1.35, 0), (.39, 1.1, -1))], (chime([84, 91], .09), .5, -3)), -21, wet=.08, ir=SUNNY)

    # Dream and the neighbours: soft grass steps, a squeak, a sparrow.
    for i, t in enumerate([(.10, .36), (.80, 1.02), (1.49, 1.70), (3.06, 3.30)], 1):
        W(f'grass{i}', cut('521587', *t, rate=1.18, fout=.1), -30, hpf=140, lpf=7500)
    W('hello', S((cut('861825', 0, .16, rate=.9), 0, -5), (ns(KALIMBA, 72, .2, 84, tail=.7), .05, 0), (ns(KALIMBA, 79, .35, 84, tail=.9), .15, 0)), -20, **bright)
    W('chirp', S((cut('628949', 3.12, 3.42, fout=.1), 0, -2), (ns(KALIMBA, 76, .2, 80, tail=.6), .02, -1), (ns(KALIMBA, 88, .3, 74, tail=.6), .11, -1)), -18, hpf=200, **bright)


def cast():
    """One voice for each character's own trick (somang/cast.js): real animals,
    pitched up a little so they sound small."""
    W = lambda name, x, lv, **k: write('somang/sfx/' + name, x, lv, **k)
    soft = dict(wet=.08, ir=SUNNY)
    W('roar', cut('467762', 0, 1.2, rate=1.22, fout=.3), -17, hpf=90, **soft)
    W('trumpet', cut('527845', .05, 1.2, rate=1.18, fout=.3), -18, hpf=150, lpf=9000, **soft)
    W('croak', cut('536759', .06, .55, rate=1.1, fout=.08), -18.5, **soft)
    W('oink', cut('442906', 0, .72, rate=1.12, fout=.1), -18.5, hpf=120, lpf=9000, **soft)
    W('neigh', cut('269571', .1, 1.4, rate=1.2, fout=.25), -18.5, hpf=180, **soft)
    W('meow', cut('448084', 0, .58, fout=.12), -19, hpf=200, **soft)
    W('woof', S((cut('583142', .10, .36, rate=1.12, fout=.08), 0, 0), (cut('583142', .60, .92, rate=1.18, fout=.1), .24, -1)), -18.5, hpf=150, **soft)
    W('squeak', cut('705839', .04, .58, fout=.1), -19, hpf=200, lpf=9000, **soft)
    W('snore', cut('108519', 1.98, 2.66, rate=1.1, fin=.08, fout=.3), -23, hpf=100, lpf=6000)
    W('boing', cut('383240', 0, .55, fout=.2), -18.5, **soft)
    W('whistle', cut('497092', .05, 1.15, rate=1.25, fin=.03, fout=.1), -22, lpf=8000, **soft)


if __name__ == '__main__':
    game = sys.argv[1]
    OUT = sys.argv[2] if len(sys.argv) > 2 else lab.BUILD + '/' + ('somang' if game == 'cast' else game)
    fetch()
    dict(survival=survival, somang=somang, cast=cast)[game]()
    json.dump(MANIFEST, open(f'{OUT}/recorded.json', 'w'), indent=0)
    for k, m in MANIFEST.items():
        flag = '' if abs(m['want'] - m['got']) < 1.5 else '  <-- limited'
        print(f"{k.split('/', 1)[1]:18s}{m['sec']:6.2f}s want{m['want']:6.1f} got{m['got']:6.1f} {m['kb']:6.1f}KB{flag}")
    print(len(MANIFEST), 'sounds', round(sum(m['kb'] for m in MANIFEST.values())), 'KB')
