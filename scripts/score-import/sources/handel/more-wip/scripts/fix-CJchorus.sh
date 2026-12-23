# The final chord is written \breve*1/2 (a breve squeezed into one 4/4 bar); the engine has no breve, so write it as a whole note.
perl -pi -e 's/\\breve\*1\/2/1/g' "$1"/*.ily
