"""Prepare a converted MusicXML file for printing with MuseScore Studio: drop the source's forced
system and page breaks (<print new-system/new-page>) so MuseScore lays the music out evenly, and set
the title. Usage: python3 print-musicxml.py in.musicxml out.musicxml "Title" ["Subtitle"]
"""
import sys
import xml.etree.ElementTree as ET
tree = ET.parse(sys.argv[1]); root = tree.getroot()
for m in root.iter('measure'):
    for p in m.findall('print'):
        m.remove(p)
for c in root.findall('credit'):
    root.remove(c)
work = root.find('work')
if work is None:
    work = ET.Element('work'); root.insert(0, work)
for c in list(work):
    work.remove(c)
ET.SubElement(work, 'work-title').text = sys.argv[3]
mt = root.find('movement-title')
if mt is not None:
    root.remove(mt)
if len(sys.argv) > 4:
    mt = ET.Element('movement-title'); mt.text = sys.argv[4]; root.insert(1, mt)
tree.write(sys.argv[2], encoding='utf-8', xml_declaration=True)
