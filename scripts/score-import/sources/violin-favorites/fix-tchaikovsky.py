"""Repair one bar of PDMX 4988702 (Tchaikovsky, Violin Concerto I) before converting.
Usage: python3 fix-tchaikovsky.py in.musicxml out.musicxml

In the solo violin part (P18), the 289th measure (printed bar 277; the cadenza's X1-X11 measures come
before it) holds two stray spacer rests from editing: a whole-bar rest after the first beat's run, undone
by <backup 1920>, and a quarter rest laid over the fourth beat between <backup 160> and <backup 320>.
Together they make the bar 4316 divisions long instead of 1920, which pushes every later solo bar a
beat out of line with the orchestra. Removing the two rests and their backups leaves the bar's notes
(run, triplet, run, triplet) in order and exactly one 4/4 bar long. No pitch or rhythm changes.
"""
import sys
import xml.etree.ElementTree as ET

tree = ET.parse(sys.argv[1])
part = [p for p in tree.getroot().findall('part') if p.get('id') == 'P18'][0]
measure = part.findall('measure')[288]
els = list(measure)
drop = []
for i, el in enumerate(els):
    if el.tag == 'note' and el.find('rest') is not None and el.findtext('duration') in ('1920', '480'):
        drop.append(el)
        before, after = els[i - 1], els[i + 1]
        if el.findtext('duration') == '1920':
            assert after.tag == 'backup' and after.findtext('duration') == '1920'
            drop.append(after)
        else:
            assert before.tag == 'backup' and before.findtext('duration') == '160'
            assert after.tag == 'backup' and after.findtext('duration') == '320'
            drop += [before, after]
assert len(drop) == 5, len(drop)
for el in drop:
    measure.remove(el)
# What remains must be one 4/4 bar (1920 divisions; tuplets are rounded by a few divisions).
pos = end = 0
for el in measure:
    if el.tag == 'note' and el.find('chord') is None and el.find('grace') is None:
        pos += int(el.findtext('duration')); end = max(end, pos)
    elif el.tag == 'backup':
        pos -= int(el.findtext('duration'))
    elif el.tag == 'forward':
        pos += int(el.findtext('duration'))
assert abs(end - 1920) <= 8, end
tree.write(sys.argv[2], encoding='utf-8', xml_declaration=True)
