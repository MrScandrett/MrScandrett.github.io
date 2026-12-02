"""Write out measured tremolos in a MusicXML file before converting it.
Usage: python3 expand-tremolos.py in.musicxml out.musicxml
"""
import sys
import xml.etree.ElementTree as ET

tree = ET.parse(sys.argv[1])
# Measured tremolos are written out as the repeated notes they stand for (each slash adds one beam to
# the note's own flags: a slashed quarter is eighths, a slashed eighth sixteenths), as LilyPond imports do (README: "Measured tremolos are written out"). Three slashes are
# unmeasured rolls (the timpani) and stay held. A chord's tremolo sits on its first note; the copies
# repeat the whole chord. Ties stay on the outer copies.
import copy
FLAGS = {'whole': 0, 'half': 0, 'quarter': 0, 'eighth': 1, '16th': 2}
SUB = {1: ('eighth', 2), 2: ('16th', 4), 3: ('32nd', 8)}   # beams -> type, notes per quarter
expanded = 0
for part in tree.getroot().findall('part'):
    divisions = 1
    for measure in part.findall('measure'):
        d = measure.find('attributes/divisions')
        if d is not None:
            divisions = int(d.text)
        els = list(measure)
        i = 0
        while i < len(els):
            el = els[i]
            trem = el.find('notations/ornaments/tremolo') if el.tag == 'note' else None
            slashes = int(trem.text) if trem is not None and trem.get('type', 'single') == 'single' else 0
            beams = FLAGS.get(el.findtext('type'), 9) + slashes
            if el.find('chord') is not None or not slashes or slashes > 2 or beams not in SUB or el.find('time-modification') is not None:
                i += 1; continue
            group = [el]
            while i + len(group) < len(els) and els[i + len(group)].tag == 'note' and els[i + len(group)].find('chord') is not None:
                group.append(els[i + len(group)])
            kind, per_quarter = SUB[beams]
            sub = divisions // per_quarter
            dur = int(el.findtext('duration'))
            if divisions % per_quarter or dur % sub or dur // sub < 2:
                i += len(group); continue
            k = dur // sub
            at = list(measure).index(el)
            for g in group:
                measure.remove(g)
            copies = []
            for c in range(k):
                for g in group:
                    n = copy.deepcopy(g)
                    n.find('duration').text = str(sub)
                    n.find('type').text = kind
                    for dot in n.findall('dot'):
                        n.remove(dot)
                    for orn in n.findall('notations/ornaments'):
                        for t in orn.findall('tremolo'):
                            orn.remove(t)
                    for tie in n.findall('tie') + n.findall('notations/tied'):
                        if (tie.get('type') == 'start' and c < k - 1) or (tie.get('type') == 'stop' and c > 0):
                            (n if tie.tag == 'tie' else n.find('notations')).remove(tie)
                    if c > 0:   # dynamics and articulations print once
                        for a in n.findall('notations/articulations') + n.findall('notations/dynamics'):
                            n.find('notations').remove(a)
                    copies.append(n)
            for j, n in enumerate(copies):
                measure.insert(at + j, n)
            expanded += 1
            els = list(measure)
            i = at + len(copies)
print('measured tremolos written out:', expanded, file=sys.stderr)
tree.write(sys.argv[2], encoding='utf-8', xml_declaration=True)
