#!/bin/bash
# messiah_one.sh PIECE : convert one Messiah number in a minimal copy of the edition
set -e
S=/private/tmp/claude-501/s/245322998751/scratchpad; R=$S/dl/messiah/Messiah-lys; p=$1
W=$S/mw/$p; rm -rf $W; mkdir -p $W/Haendel/Oratorio/Messiah; cp -r $R/Haendel/Oratorio/Messiah/$p $W/Haendel/Oratorio/Messiah/
python3 -I $S/scripts/messiah_wrap.py $W $p
[ -f $S/scripts/fix-$p.sh ] && bash $S/scripts/fix-$p.sh $W/Haendel/Oratorio/Messiah/$p
perl -pi -e 's/(^|[^-])-\|/$1-!/g' $W/Haendel/Oratorio/Messiah/$p/*.ily
(cd $W && lilypond -dbackend=null --loglevel=ERROR $p.ly >/dev/null 2>&1 || true)
cd "/Users/evanscandrett/Documents/01 Professional Work/GitHubTutorialSTEAM"
LILYPOND=/opt/homebrew/bin PYTHON=$S/venv/bin/python scripts/score-import/import.sh m-$p $W $p.ly $W/$p.midi $S/out "${@:2}" 2>&1 | tail -3 || true
