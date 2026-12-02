#!/bin/bash
# Rebuild the violin-favorites scores from their archived sources, compare each with its MIDI, and
# (with MERGE=1) write them into data/score-library.json.
#
#   PDMX_DIR=…/pdmx MUTOPIA_DIR=…/paganini24 OUT=/tmp/violin LILYPOND=/path/to/lilypond/bin \
#   PYTHON=/path/to/python-with-mido scripts/score-import/sources/violin-favorites/reproduce.sh
#
# PDMX_DIR holds the files named in pdmx-metadata/pdmx-rows.json (mxl/… and mid/…), extracted from
# mxl.tar.gz and mid.tar.gz of https://zenodo.org/records/15571083. MUTOPIA_DIR holds Caprice_24.ly from
# Mutopia 2000 (https://www.mutopiaproject.org/ftp/PaganiniN/O1/Caprice_24/). Run from the repository root.
set -euo pipefail
: "${PDMX_DIR:?}" "${MUTOPIA_DIR:?}" "${OUT:?}" "${LILYPOND:?}"
PY=${PYTHON:-python3}
export LILYPOND PYTHON="$PY"
HERE=scripts/score-import
V=$HERE/sources/violin-favorites
mkdir -p "$OUT"
row() { python3 -I -c "import json,sys;r=[r for r in json.load(open('$V/pdmx-metadata/pdmx-rows.json')) if r['metadata'].endswith('/'+sys.argv[1]+'.json')][0];print(r[sys.argv[2]][2:])" "$1" "$2"; }
unpack() { python3 -I -c "
import zipfile,xml.etree.ElementTree as ET,sys
z=zipfile.ZipFile(sys.argv[1]); c=ET.fromstring(z.read('META-INF/container.xml'))
open(sys.argv[2],'wb').write(z.read(c.find('.//{*}rootfile').get('full-path')))" "$1" "$2"; }
compare() {  # name
  node "$HERE/verify-midi.mjs" "$PWD" "$OUT/$1.json" "$OUT/$1.midi.json" | grep -v '^   ' || true
  node "$HERE/sources/composer-favorites/compare-midi.mjs" "$PWD" "$OUT/$1.json" "$OUT/$1.midi.json" 2>/dev/null | grep -E '^(exact|classify)' || true
}
clean() {  # raw.json → score JSON with only key, time, pickup and staves
  python3 -I -c "
import json,sys;d=json.load(open(sys.argv[1]));[d.pop(k,None) for k in ('measures','startMeasure','id','title')]
if not d.get('pickup'): d.pop('pickup',None)
json.dump(d,open(sys.argv[2],'w'))" "$1" "$2"
}
bridge() {  # name musicxml bars staves instruments
  python3 -I "$HERE/musicxml-piano-events.py" "$2" "$3" > "$OUT/$1.events"
  python3 -I "$HERE/events2score.py" "$OUT/$1.events" --staves "$4" --instruments "$5" > "$OUT/$1.raw.json"
  clean "$OUT/$1.raw.json" "$OUT/$1.json"
}

# Saint-Saëns, The Swan: violin and piano, straight through the MusicXML bridge.
unpack "$PDMX_DIR/$(row 2180726 mxl)" "$OUT/swan.musicxml"
bridge saint-saens-the-swan-violin "$OUT/swan.musicxml" 28 "Violin,Piano right hand,Piano left hand" "violin,piano,piano"
"$PY" -I "$HERE/midinotes.py" "$PDMX_DIR/$(row 2180726 mid)" > "$OUT/saint-saens-the-swan-violin.midi.json"
echo "== saint-saens-the-swan-violin"; compare saint-saens-the-swan-violin

# Elgar, Salut d'Amour: the B♭ edition has repeats and endings, which the bridge does not read, so it
# goes through musicxml2ly and LilyPond (its \header block does not parse, so it is removed), keeps the
# violin and the two piano staves, and is moved to Elgar's E major. Bars 37-38 are natural harmonics,
# which the edition writes as a stopped note plus the touched note; the score shows the sounding pitch.
W=$(mktemp -d); cp "$PDMX_DIR/$(row 5974176 mxl)" "$W/salut.mxl"
(cd "$W" && "$LILYPOND/musicxml2ly" --no-beaming -o salut.ly salut.mxl > mx.log 2>&1)
perl -0pi -e 's/\\header \{.*?\n\}\n//s' "$W/salut.ly"
$HERE/import.sh salut-bb "$W" salut.ly "$PDMX_DIR/$(row 5974176 mid)" "$OUT" --staves "Violin,Piano right hand,Piano left hand" \
  --instruments "violin,piano,piano" --keep Staff1,Staff5,Staff9 > "$OUT/salut-bb.log" || true
test -s "$OUT/salut-bb.json"
echo "== salut-bb (as written, in B♭)"; compare salut-bb
python3 -I -c "import json,sys;d=json.load(open(sys.argv[1]));d['key']=-2;json.dump(d,open(sys.argv[1],'w'))" "$OUT/salut-bb.json"
node "$V/transpose.mjs" "$PWD" "$OUT/salut-bb.json" "$OUT/elgar-salut-damour-violin.json" 6 3 4
perl -pi -e 's/\(A5 E7\)\/2/E7\/2/; s/\(B5 B6\)\/2/B6\/2/' "$OUT/elgar-salut-damour-violin.json"
clean "$OUT/elgar-salut-damour-violin.json" "$OUT/elgar-salut-damour-violin.json"

# Massenet, Méditation: the library's tuba-and-piano transcription (massenet-meditation), moved back to
# D major with the solo line two octaves up. Its MIDI check is the original's.
python3 -I -c "
import json,sys;e=json.load(open('data/score-library.json'))['scores']['massenet-meditation']
json.dump({k:e[k] for k in ('key','time','pickup','staves') if k in e},open(sys.argv[1],'w'))" "$OUT/meditation-bb.json"
node "$V/transpose.mjs" "$PWD" "$OUT/meditation-bb.json" "$OUT/massenet-meditation-violin.json" 4 2 2 0 2

# Tchaikovsky, Violin Concerto I: full score. Repair the corrupt solo bar, turn hidden layout notes into
# spacers, write out measured tremolos, then the bridge.
unpack "$PDMX_DIR/$(row 4988702 mxl)" "$OUT/tchaikovsky.musicxml"
python3 -I "$V/fix-tchaikovsky.py" "$OUT/tchaikovsky.musicxml" "$OUT/t1.musicxml"
python3 -I "$V/strip-invisible.py" "$OUT/t1.musicxml" "$OUT/t2.musicxml"
python3 -I "$V/expand-tremolos.py" "$OUT/t2.musicxml" "$OUT/tchaikovsky-fixed.musicxml"
bridge tchaikovsky-violin-concerto-1 "$OUT/tchaikovsky-fixed.musicxml" 351 \
  "Flute I,Flute II,Oboe I,Oboe II,Clarinet in A I,Clarinet in A II,Clarinet in B♭ I,Clarinet in B♭ II,Bassoon I,Bassoon II,Horn I,Horn II,Horn III,Horn IV,Trumpet I,Trumpet II,Timpani,Solo violin,Violins I,Violins II,Violas,Cellos,Double basses" \
  "flute,flute,oboe,oboe,clarinet,clarinet,clarinet,clarinet,bassoon,bassoon,horn,horn,horn,horn,trumpet,trumpet,timpani,violin,strings,strings,strings,cello,contrabass"
"$PY" -I "$HERE/midinotes.py" "$PDMX_DIR/$(row 4988702 mid)" > "$OUT/tchaikovsky-violin-concerto-1.midi.json"
echo "== tchaikovsky-violin-concerto-1"; compare tchaikovsky-violin-concerto-1

# Mendelssohn, Violin Concerto I: the solo part, tremolos written out.
unpack "$PDMX_DIR/$(row 5173331 mxl)" "$OUT/mendelssohn.musicxml"
python3 -I "$V/expand-tremolos.py" "$OUT/mendelssohn.musicxml" "$OUT/mendelssohn-fixed.musicxml"
bridge mendelssohn-violin-concerto-1 "$OUT/mendelssohn-fixed.musicxml" 526 "Solo violin" "violin"
"$PY" -I "$HERE/midinotes.py" "$PDMX_DIR/$(row 5173331 mid)" > "$OUT/mendelssohn-violin-concerto-1.midi.json"
echo "== mendelssohn-violin-concerto-1"; compare mendelssohn-violin-concerto-1

# Bach, Chaconne: the last movement of the whole Partita (measure index 162 on). Its MIDI is the whole
# Partita, so the comparison starts at the Chaconne's first note.
unpack "$PDMX_DIR/$(row 5495876 mxl)" "$OUT/partita2.musicxml"
python3 -I "$V/slice-musicxml.py" "$OUT/partita2.musicxml" "$OUT/chaconne.musicxml" 162
bridge bach-chaconne "$OUT/chaconne.musicxml" 257 "Violin" "violin"
"$PY" -I "$HERE/midinotes.py" "$PDMX_DIR/$(row 5495876 mid)" > "$OUT/partita2.midi.json"
python3 -I -c "
import json,sys;d=json.load(open(sys.argv[1]));off=min(n['start'] for n in d if n['start']>=1225)
json.dump([dict(n,start=n['start']-off) for n in d if n['start']>=off-0.01],open(sys.argv[2],'w'))" "$OUT/partita2.midi.json" "$OUT/bach-chaconne.midi.json"
echo "== bach-chaconne"; compare bach-chaconne

# Paganini, Caprice 24: Mutopia engraves the theme and each variation as its own \score, so
# caprice24-whole.ly joins them (and renders a MIDI that includes Variation V, which Mutopia's leaves out).
W=$(mktemp -d); head -n 381 "$MUTOPIA_DIR/Caprice_24.ly" > "$W/Caprice_24_body.ly"; cp "$V/paganini24/caprice24-whole.ly" "$W/"
(cd "$W" && "$LILYPOND/lilypond" --loglevel=ERROR -o whole caprice24-whole.ly)
$HERE/import.sh paganini-caprice-24 "$W" caprice24-whole.ly "$W/whole.midi" "$OUT" --staves "Violin" --instruments "violin" > "$OUT/paganini.log" || true
test -s "$OUT/paganini-caprice-24.json"
clean "$OUT/paganini-caprice-24.json" "$OUT/paganini-caprice-24.json"
echo "== paganini-caprice-24"; compare paganini-caprice-24

if [ "${MERGE:-}" = 1 ]; then python3 "$V/merge.py" data/score-library.json "$OUT"; fi
