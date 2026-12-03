# messiah_wrap.py ROOT PIECE : write ROOT/PIECE.ly, a standalone LilyPond file for one number of
# Sceaux's Messiah (Mutopia 1732), replacing his nenuvar helper commands with plain LilyPond.
import re, sys, os
root, piece = sys.argv[1], sys.argv[2]
d = f'Haendel/Oratorio/Messiah/{piece}'
score = open(os.path.join(root, d, 'score.ily')).read()
score = re.sub(r'\\includeNotes\s*"([^"]+)"', lambda m: '{ \\include "%s/%s.ily" }' % (d, m.group(1)), score)
score = re.sub(r'\\include(Lyrics|Figures)\s*"[^"]+"', '', score)
score = score.replace('\\withLyrics', '')
score = re.sub(r'StaffGroupNo(Bar|Bracket)', 'StaffGroup', score)
score = re.sub(r'\\layout\s*\{[^{}]*\}', r'\\layout { }', score)
score = re.sub(r'\\midi\s*\{(?:[^{}]|\{[^{}]*\})*\}', r'\\midi { }', score)
head = r'''\version "2.12.0"
\include "italiano.ly"
instrumentName = #(define-music-function (parser location m) (markup?) (make-music 'SequentialMusic 'elements '()))
characterName = #(define-music-function (parser location m) (markup?) (make-music 'SequentialMusic 'elements '()))
midiTempo = #(define-music-function (parser location n) (number?) (make-music 'SequentialMusic 'elements '()))
#(define-markup-command (character layout props arg) (markup?) (interpret-markup layout props arg))
fermataMarkup = \markup \musicglyph "scripts.ufermata"
alternatives = #(define-music-function (parser location first second) (ly:music? ly:music?)
  #{ \set Score.repeatCommands = #'((volta "1.")) $first
     \set Score.repeatCommands = #'((volta #f) end-repeat (volta "2.")) $second
     \set Score.repeatCommands = #'((volta #f)) #})
fineMark = { }
dacapoMark = { }
'''
head += 'global = { \\include "%s/global.ily" }\n' % d
open(os.path.join(root, piece + '.ly'), 'w').write(head + score)
# Some note files include others (tromba12 = tromba-notes1 \\ tromba-notes2): rewrite those too.
for f in os.listdir(os.path.join(root, d)):
    if f.endswith('.ily'):
        fp = os.path.join(root, d, f); t = open(fp).read()
        u = re.sub(r'\\includeNotes\s*"([^"]+)"', lambda m: '{ \\include "%s/%s.ily" }' % (d, m.group(1)), t)
        if u != t: open(fp, 'w').write(u)
