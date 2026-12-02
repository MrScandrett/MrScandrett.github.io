"""Rebuild the six Brandenburg movements and compare each with LilyPond's own MIDI.

Usage: PYTHON=/path/to/python-with-mido python3 reproduce.py OUTPUT_DIRECTORY
Requires LilyPond/convert-ly 2.26 on PATH and Node. Writes temporary outputs, not the library.

The archived Mutopia sources are not edited. Two pitch fixes are applied to the temporary copies
(see README.md): the No. 2 trumpet's \\transposition f -> f', and the No. 1 violino piccolo's
redundant \\transposition ees' in the already-transposed ViolinoPiccoloNotes.
"""
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
IMPORT = HERE.parents[1]
REPO = IMPORT.parents[1]
OUT = Path(sys.argv[1]).resolve()
OUT.mkdir(parents=True, exist_ok=True)
env = dict(os.environ, LILYPOND=str(Path(shutil.which('lilypond')).parent))

NO1 = ('Horn 1,Horn 2,Oboe 1,Oboe 2,Oboe 3,Bassoon,Violino piccolo,Violin I,Violin II,Viola,Cello,Continuo',
       'horn,horn,oboe,oboe,oboe,bassoon,violin,violin,violin,viola,cello,cello')
NO2 = ('Trumpet in F,Recorder,Oboe,Solo violin,Violin I,Violin II,Viola,Violone,Cello / continuo',
       'trumpet,flute,oboe,violin,violin,violin,viola,contrabass,cello')
JOBS = [
    ('bach-brandenburg-1-1', 'BWV1046-1', 'score.ly', *NO1),
    ('bach-brandenburg-1-2', 'BWV1046-2', 'score.ly', *NO1),
    ('bach-brandenburg-2-1', 'BWV1047', 'mvtA.ly', *NO2),
    ('bach-brandenburg-2-2', 'BWV1047', 'mvtB.ly', 'Recorder,Oboe,Solo violin,Cello / continuo', 'flute,oboe,violin,cello'),
    ('bach-brandenburg-2-3', 'BWV1047', 'mvtC.ly', *NO2),
    ('bach-brandenburg-5-3', 'BWV1050-3', 'score.ly',
     'Flute,Solo violin,Violin,Viola,Cello,Violone,Harpsichord right hand,Harpsichord left hand',
     'flute,violin,violin,viola,cello,contrabass,piano,piano'),
]


def fix(work):
    notes = work / 'notes.ly'
    if not notes.exists():
        return
    text = notes.read_text()
    if 'Atromba' in text:  # No. 2: the trumpet in F sounds a fourth ABOVE written pitch
        text = re.sub(r'\\transposition f\s*$', "\\\\transposition f'", text, flags=re.M)
    # No. 1: ViolinoPiccoloNotes is already \transpose'd to sounding pitch; drop its \transposition
    text = re.sub(r"(ViolinoPiccoloNotes = .*?)\\transposition ees'", r'\1', text, count=1, flags=re.S)
    notes.write_text(text)


for name, folder, main, staves, instruments in JOBS:
    with tempfile.TemporaryDirectory(prefix='brandenburg-') as tmp:
        work = Path(tmp) / 'src'
        shutil.copytree(HERE / folder, work)
        fix(work)
        midi = Path(main).stem + '.midi'  # import.sh renders it in its own working copy
        result = subprocess.run(['bash', str(IMPORT / 'import.sh'), name, str(work), main, midi, str(OUT),
                                 '--staves', staves, '--instruments', instruments],
                                capture_output=True, env=env)
        report = result.stdout + result.stderr
        (OUT / (name + '.verify.txt')).write_bytes(report)
        print(report.decode().split('\n   ')[0], flush=True)
        if result.returncode:
            raise RuntimeError(f'{name}: conversion or MIDI comparison failed')
