# sinfonia-endings.py score.json: Sceaux's \alternatives only sets repeatCommands, so LilyPond logs the end-repeat
# but no ending brackets. Mark bar 12 as the first ending and bar 13 as the second.
import json, sys
d = json.load(open(sys.argv[1]))
for st in d['staves']:
  for v in (st['voices'] if 'voices' in st else [st]):
    bars = v['notes'].split('|')
    for i, n in ((11, '1'), (12, '2')):
      assert '@' + n not in bars[i]
      bars[i] = ' @' + n + ' ' + bars[i].lstrip()
    v['notes'] = '|'.join(bars)
json.dump(d, open(sys.argv[1], 'w'))
