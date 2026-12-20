"""Small harmony helpers: chord spelling and smooth voicings."""

NAMES = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6,
         'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}
QUAL = {'': [0, 4, 7], 'm': [0, 3, 7], '7': [0, 4, 7, 10], 'maj7': [0, 4, 7, 11], 'm7': [0, 3, 7, 10],
        'sus4': [0, 5, 7], 'sus2': [0, 2, 7], 'add9': [0, 4, 7, 14], 'dim': [0, 3, 6], '6': [0, 4, 7, 9],
        'm6': [0, 3, 7, 9], '5': [0, 7], 'madd9': [0, 3, 7, 14], 'm9': [0, 3, 7, 10, 14]}


def parse(sym):
    """'F', 'Dm', 'C7', 'F/A', 'Gm7' -> (root pc, pcs, bass pc)."""
    bass = None
    if '/' in sym:
        sym, b = sym.split('/')
        bass = NAMES[b]
    root = sym[:2] if len(sym) > 1 and sym[1] in '#b' else sym[:1]
    q = sym[len(root):]
    r = NAMES[root]
    pcs = [(r + i) % 12 for i in QUAL[q]]
    return r, pcs, (r if bass is None else bass)


def voicing(sym, lo, hi, prev=None, count=None):
    """Pick chord tones in [lo, hi] close to the previous voicing."""
    _, pcs, _ = parse(sym)
    cands = [p for p in range(lo, hi + 1) if p % 12 in pcs]
    count = count or min(len(pcs), 4)
    best, score = None, None
    import itertools
    for combo in itertools.combinations(cands, count):
        got = {p % 12 for p in combo}
        need = set(pcs[:3]) if len(pcs) >= 3 else set(pcs)
        if not need.issubset(got) and len(pcs) <= count:
            continue
        if not need.issubset(got):
            continue
        spread = combo[-1] - combo[0]
        if spread > 14:
            continue
        s = 0
        if prev:
            s = sum(min(abs(a - b) for b in prev) for a in combo)
        else:
            s = abs((combo[0] + combo[-1]) / 2 - (lo + hi) / 2)
        if score is None or s < score:
            best, score = combo, s
    return list(best) if best else sorted(cands[:count])


def bass_note(sym, lo=36, hi=50):
    _, _, b = parse(sym)
    for p in range(lo, hi + 1):
        if p % 12 == b:
            return p
    return lo


def tone(sym, degree, lo, hi):
    """Chord tone by index (0 root, 1 third, 2 fifth, 3 seventh) nearest the middle of the range."""
    r, pcs, _ = parse(sym)
    pc = pcs[degree % len(pcs)]
    opts = [p for p in range(lo, hi + 1) if p % 12 == pc]
    mid = (lo + hi) / 2
    return min(opts, key=lambda p: abs(p - mid)) if opts else lo
