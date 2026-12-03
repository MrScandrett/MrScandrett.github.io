# pifa-fine.py score.json: the Pifa is da capo. Its Fine falls mid-bar 11 (after the bass's fermata C, before its
# lead-in to bar 12), so split bar 11 there (8 + 4 eighths, both numbered 11), put @Fine after the first part and
# D.C. al Fine on the last bar.
import json, sys
d = json.load(open(sys.argv[1]))
SPLIT = {  # staff index -> (first part, second part) of bar 11
  0: ('@A G5/8.+tr F5/16 E5/8 E5/4 D5/8 C5/4~^', '@A C5/2'),
  1: ('@A E5/8.~ D5/16 C5/8 C5/4 B4/8 C5/4~^', '@A C5/2'),
  2: ('@A C3/4 F3/8 G3/4 G2/8 C3/4^', '@A D3/8 E3/4 F#3/8'),
}
for i, st in enumerate(d['staves']):
  v = st['voices'][0] if 'voices' in st else st
  bars = v['notes'].split('|')
  a, b = SPLIT[i]
  assert bars[10].strip().endswith(('C5/2.^', 'F#3/8')), bars[10]
  bars[10:11] = [' @L:4 ' + a + ' @Fine ', ' @L:2 @N:11 ' + b + ' ']
  bars[-1] = bars[-1].rstrip() + ' @DC'
  v['notes'] = '|'.join(bars)
json.dump(d, open(sys.argv[1], 'w'))
