# Olson's Mutopia guitar sources write the guitar an octave above sounding and transpose only in \midi.
# Redefine each named voice an octave down (sounding pitch) and use the guitar's octave clef.
local $/; $_=<>;
my @v = /^(\w+Voice\w*|guitar\w+)\s*=\s*(?:\\transpose|\{|\\relative)/mg;
my %seen; @v = grep { !$seen{$_}++ } @v;
my $redef = join('', map { "$_ = \\transpose c' c \\$_\n" } @v);
s/^\\score/$redef\\score/m;
s/\\clef "treble"/\\clef "treble_8"/g;
print;
