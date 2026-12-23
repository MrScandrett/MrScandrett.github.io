"""Add the violin favourites to data/score-library.json.
Usage: python3 merge.py LIBRARY.json CONVERTED_DIR

CONVERTED_DIR holds <id>.json for each score in entries.py, as reproduce.sh writes them (key, time,
pickup, staves). Each entry's metadata goes on top, plus these fix-ups the converter cannot know:
  - Tchaikovsky: the cadenza's twelve unnumbered bars (X1-X12 in the score) print as bar 212 and the
    bar after it as 213, so bar numbers match the PDF.
  - Méditation: the solo staff was the tuba's; after transposing it is the violin's, in treble clef.
  - With a piano, the violin staff is labelled "Solo violin", so it plays from the solo samples.
  - Chaconne: the PDF numbers the two-beat pickup as bar 1, so the first full bar is 2.
Existing entries with the same id are replaced, so running it twice changes nothing.
"""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ns = {}
exec(open(os.path.join(HERE, 'entries.py'), encoding='utf-8').read(), ns)
E = ns['E']
ORDER = ['title', 'subtitle', 'composer', 'keyName', 'key', 'time', 'pickup', 'startMeasure', 'tempo', 'tempoText',
         'instrument', 'complete', 'excerpt', 'sections', 'guide', 'source', 'staves']

lib_path, conv = sys.argv[1], sys.argv[2]
lib = json.load(open(lib_path, encoding='utf-8'))


def mark_bars(text, marks):
    bars = text.split('|')
    for i, mark in marks.items():
        bars[i] = ' ' + mark + ' ' + bars[i].lstrip()
    return '|'.join(bars)


for sid, meta in E.items():
    score = json.load(open(os.path.join(conv, sid + '.json'), encoding='utf-8'))
    for k in ('id', 'title', 'measures', 'startMeasure'):
        score.pop(k, None)
    if sid == 'tchaikovsky-violin-concerto-1':
        st = score['staves'][0]
        marks = {i: '@N:212' for i in range(212, 224)}
        marks[224] = '@N:213'
        st['notes'] = mark_bars(st['notes'], marks)
    if sid == 'massenet-meditation-violin':
        score['staves'][0].update(instrument='violin', clef='treble')
    # With a piano, the violin is the soloist: "Solo violin" plays from the solo violin samples, which
    # reach C7, rather than the orchestral section's, which stop at D6.
    if len(score['staves']) > 1 and score['staves'][0].get('instrument') == 'violin':
        score['staves'][0]['label'] = 'Solo violin'
    entry = {**score, **meta}
    lib['scores'][sid] = {k: entry[k] for k in ORDER if k in entry}
    extra = set(entry) - set(ORDER)
    assert not extra, (sid, extra)

with open(lib_path, 'w', encoding='utf-8') as f:
    json.dump(lib, f, ensure_ascii=False, indent=2)
    f.write('\n')
print('merged', len(E), 'scores')
