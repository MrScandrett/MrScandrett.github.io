# lyric_bars.py W PIECE: from the wrapper W/PIECE.ly write W/PIECE-lyr.ly, which attaches each \includeLyrics to its
# voice and logs every syllable with its bar number, then print the words bar by bar per voice.
import re, sys, os, subprocess, collections
W, p = sys.argv[1], sys.argv[2]
src = open(os.path.join(W, p + '.ly')).read()
d = f'Haendel/Oratorio/Messiah/{p}'
orig = open(os.path.join(W, d, 'score.ily')).read()
lyr = re.findall(r'\\includeLyrics\s*"([^"]+)"', orig)
k = [0]
def staff(m):
    body = m.group(1); name = 'v%d' % k[0]; ly = lyr[k[0]]; k[0] += 1
    body = re.sub(r'\\includeNotes\s*"([^"]+)"', lambda n: '{ \\include "%s/%s.ily" }' % (d, n.group(1)), body)
    return '\\new Staff << \\new Voice = "%s" \\with { autoBeaming = ##f melismaBusyProperties = #\'(melismaBusy slurMelismaBusy tieMelismaBusy beamMelismaBusy completionBusy) } << %s >> >> \\new Lyrics \\with { \\consists #dump-lyr } \\lyricsto "%s" { \\include "%s/%s.ily" }' % (name, body, name, d, ly)
orig2 = re.sub(r'\\new Staff\s*\\withLyrics\s*<<(.*?)>>\s*\\includeLyrics\s*"[^"]+"', staff, orig, flags=re.S)
orig2 = re.sub(r'\\includeNotes\s*"([^"]+)"', lambda m: '{ \\include "%s/%s.ily" }' % (d, m.group(1)), orig2)
orig2 = re.sub(r'\\include(Figures)\s*"[^"]+"', '', orig2)
orig2 = re.sub(r'StaffGroupNo(Bar|Bracket)', 'StaffGroup', orig2)
orig2 = re.sub(r'\\layout\s*\{[^{}]*\}', r'\\layout { }', orig2)
orig2 = re.sub(r'\\midi\s*\{(?:[^{}]|\{[^{}]*\})*\}', '', orig2)
head = src[:src.index('\\score')]
eng = r'''
#(define (dump-lyr context)
   (make-engraver (listeners ((lyric-event engraver ev)
     (let ((c (ly:translator-context engraver)))
       (format (current-error-port) "LYR ~a ~a ~a\n" (ly:context-id (ly:context-property c 'associatedVoiceContext))
               (ly:context-property c 'currentBarNumber) (ly:event-property ev 'text)))))))
'''
open(os.path.join(W, p + '-lyr.ly'), 'w').write(head + eng + orig2)
r = subprocess.run(['lilypond', '-dbackend=null', '--loglevel=WARN', p + '-lyr.ly'], cwd=W, capture_output=True, text=True)
rows = collections.OrderedDict()
for line in r.stderr.splitlines():
    if line.startswith('LYR '):
        _, v, bar, text = line.split(' ', 3); rows.setdefault(int(bar), collections.OrderedDict()).setdefault(v, []).append(text)
if not rows: print(r.stderr[-2000:])
for bar, vs in rows.items():
    print(bar, ' | '.join('%s: %s' % (v, ' '.join(t)) for v, t in vs.items()))
