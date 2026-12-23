"""Compare the transcription with Hu Haipeng's Braille edition of the same piano version (IMSLP #898604, .brf).

    node dump-notes.mjs > notes.json && python3 -I check-braille.py piano.brf notes.json

Reads the Braille music itself (octave marks, intervals down in the right hand and up in the left, doubled
intervals, accidentals lasting the bar) and compares the pitches of every bar, hand by hand."""
import json, re, sys
from collections import Counter
STEP = {}
for names in ('defghij', 'yz&=(!)', 'nopqrst', '?:$]\\[w'):
    for i, ch in enumerate(names): STEP[ch] = i
OCT = {'@': 1, '^': 2, '_': 3, '"': 4, '.': 5, ';': 6, ',': 7}
INT = {'/': 1, '+': 2, '#': 3, '9': 4, '0': 5, '3': 6, '-': 7}
PC = [0, 2, 4, 5, 7, 9, 11]
WORD = re.compile(r">(crescendo|cr|sempre|sim|mp|mf|pp|sf|[pfcd34])'?")

last = {}   # the note and doubled intervals each hand ended with: a bar may carry on from both

def read(text, down, hand):
    text = WORD.sub(' ', re.sub(r"[._]>'?", ' ', text))
    text = re.sub(r'<[lk]', ' ', text).replace('"m', ' ').replace('.k', ' ').replace('"1', ' ').replace('.8', ' ').replace('.c', ' ').replace('@c', ' ')
    out, acc, key = [], None, {3: 1}   # F is sharp in the key signature
    alter, octave, note, given = {}, None, None, set()
    prev, doubled = last.get(hand, (None, []))
    i = 0
    def pitch(d, a):
        if a is not None: alter[d] = a
        return PC[d % 7] + 12 * (d // 7 + 1) + alter.get(d, key.get(d % 7, 0))
    def interval(n, a):
        return pitch(note - n if down else note + n, a)
    while i < len(text):
        ch = text[i]; i += 1
        if ch in '%*': acc = 1 if ch == '%' else 0
        elif ch in OCT: octave = OCT[ch]
        elif ch in STEP:
            for n in doubled:            # doubled intervals sound with every note until written singly
                if n not in given and note is not None: out.append(interval(n, None))
            s = STEP[ch]
            if octave is None:
                near = [s + 7 * o for o in range(9)]
                d = min(near, key=lambda v: abs(v - prev))
                if abs(d - prev) > 2: d = s + 7 * (prev // 7)
            else: d = s + 7 * octave
            octave, note, prev, given = None, d, d, set()
            out.append(pitch(d, acc)); acc = None
        elif ch in INT and note is not None:
            n = INT[ch]
            if text[i:i + 1] == ch: doubled.append(n); i += 1
            elif n in doubled: doubled.remove(n)
            given.add(n); octave = None
            out.append(interval(n, acc)); acc = None
    for n in doubled:
        if n not in given: out.append(interval(n, None))
    last[hand] = (prev, doubled)
    return out

def bars(path):
    lines = open(path).read().replace('\r', '').split('\n')
    start = next(i for i, l in enumerate(lines) if '.f=e .drag=e4' in l)
    end = next(i for i, l in enumerate(lines) if '.danse russe4' in l)
    hands, cur = {'R': [], 'L': []}, None
    for l in lines[start + 1:end]:
        if re.fullmatch(r'\s*("3#[a-j]+|[a-j]47.*|,andante.*)?', l): continue
        m = re.match(r"\s*([a-j]{0,2}) ?([._])>'?(.*)", l)
        if m and (m[2] == '_' or m[1]): cur = 'R' if m[2] == '.' else 'L'; hands[cur].append(m[3])
        else: hands[cur][-1] = hands[cur][-1].rstrip('"') + l.strip()
    return hands

# Checked against the print, which is right in each case: bar 23 has B-G-B in its third triplet (the Braille has G as D,
# one dot out, but not in the identical bar 27); in bars 35-36 the print marks the upper staff's D natural or sharp
# again and the Braille leaves the mark out.
KNOWN = {(23, 'R'): ([62], [55]), (35, 'both'): ([87], [86]), (36, 'both'): ([86, 86], [87, 87])}

brf, notes = bars(sys.argv[1]), json.load(open(sys.argv[2]))
# Line 1 of each hand is bars 1-4, written with repeat signs; lines with two bars put a space between them.
two = {5, 13, 37, 45}
bad = 0; total = 0; n = 5
rows = list(zip(brf['R'][1:], brf['L'][1:]))
for r, l in rows:
    r, l = r.strip(), l.strip()
    pairs = [(r, l)]
    if n in two:
        r = r.replace(">pp' ", ">pp'")
        a, b = re.split(r"\s+(?:>c')?(?=[%'*;,&])", r, maxsplit=1); c, d = re.split(r'\s+', l, maxsplit=1); pairs = [(a, c), (b, d)]
    for R, Lh in pairs:
        ours = notes[n - 1]
        if 32 <= n <= 36: tests = [('both', sorted((read(R, True, 'R') if n == 32 else []) + read(Lh, False, 'L')), sorted(ours['R'] + ours['L']))]
        else: tests = [('R', sorted(read(R, True, 'R')), sorted(ours['R'])), ('L', sorted(read(Lh, False, 'L')), sorted(ours['L']))]
        for hand, theirs, mine in tests:
            total += len(mine)
            only = (sorted((Counter(theirs) - Counter(mine)).elements()), sorted((Counter(mine) - Counter(theirs)).elements()))
            if only != ([], []):
                known = KNOWN.get((n, hand)) == only
                bad += not known
                print(f"bar {n} {hand}: Braille only {only[0]}, ours only {only[1]}{' (known, see KNOWN)' if known else ''}")
        n += 1
print(f'bars 5-{n - 1}: {total} notes compared, {bad} unexplained differences')
sys.exit(bool(bad))
