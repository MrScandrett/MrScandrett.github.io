"""Keep one movement of a multi-movement MusicXML part.
Usage: python3 slice-musicxml.py in.musicxml out.musicxml FIRST_INDEX [LAST_INDEX]   (0-based measure indices)

The first kept measure gets the divisions, key, time and clef in force at that point, so the slice
reads on its own. Measures are renumbered from 1.
"""
import sys, copy
import xml.etree.ElementTree as ET

tree = ET.parse(sys.argv[1])
first = int(sys.argv[3])
for part in tree.getroot().findall('part'):
    measures = part.findall('measure')
    last = int(sys.argv[4]) if len(sys.argv) > 4 else len(measures) - 1
    state = {}
    for m in measures[:first + 1]:
        a = m.find('attributes')
        if a is None:
            continue
        for tag in ('divisions', 'key', 'time', 'staves', 'clef'):
            if a.find(tag) is not None:
                state[tag] = copy.deepcopy(a.find(tag))
    for m in measures[:first] + measures[last + 1:]:
        part.remove(m)
    head = measures[first]
    a = head.find('attributes')
    if a is None:
        a = ET.Element('attributes'); head.insert(0, a)
    for tag in ('divisions', 'key', 'time', 'staves', 'clef'):   # MusicXML's order
        if tag in state and a.find(tag) is None:
            a.append(state[tag])
    order = {t: i for i, t in enumerate(['footnote', 'level', 'divisions', 'key', 'time', 'staves', 'part-symbol', 'instruments', 'clef', 'staff-details', 'transpose', 'directive', 'measure-style'])}
    a[:] = sorted(a, key=lambda e: order.get(e.tag, 99))
    for n, m in enumerate(part.findall('measure'), 1):
        m.set('number', str(n))
tree.write(sys.argv[2], encoding='utf-8', xml_declaration=True)
