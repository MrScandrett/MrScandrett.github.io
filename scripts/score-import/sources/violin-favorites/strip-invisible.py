"""Turn invisible (print-object="no") pitched notes into invisible rests before converting.
Usage: python3 strip-invisible.py in.musicxml out.musicxml

MuseScore editions park hidden whole notes in a second voice to hold layout (PDMX 4988702 has one in
most of the brass and timpani parts' rest bars, and in the solo part before it enters) and hide the
written-out pitches of a few trills. They are not in the printed score, so they must not be in ours:
the bridge already reads an invisible rest as a spacer, so each hidden note becomes one. Hidden chord
members are dropped.
"""
import sys
import xml.etree.ElementTree as ET

KEEP = ('grace', 'cue', 'chord', 'duration', 'voice', 'type', 'dot', 'time-modification', 'staff')
tree = ET.parse(sys.argv[1])
n = 0
for part in tree.getroot().findall('part'):
    for m in part.findall('measure'):
        for el in list(m):
            if el.tag != 'note' or el.get('print-object') != 'no' or el.find('rest') is not None:
                continue
            n += 1
            if el.find('chord') is not None or el.find('grace') is not None:
                m.remove(el); continue
            for child in list(el):
                if child.tag not in KEEP:
                    el.remove(child)
            el.insert(0, ET.Element('rest'))
            for a in ('default-x', 'default-y'):
                el.attrib.pop(a, None)
tree.write(sys.argv[2], encoding='utf-8', xml_declaration=True)
print(f'{n} hidden notes made spacers', file=sys.stderr)
