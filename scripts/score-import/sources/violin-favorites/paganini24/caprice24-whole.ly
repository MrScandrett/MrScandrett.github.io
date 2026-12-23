% Wrapper: theme and all eleven variations as one score (Mutopia 2000 engraves each as its own \score,
% and its MIDI block leaves out Variation V and applies \articulate).
\include "Caprice_24_body.ly"
whole = { \music \varI \varII \varIII \varIV \varV \varVI \varVII \varVIII \varVIIII \varX \varXI }
\score { \new Staff { \set Staff.midiInstrument = "violin" \whole } \layout { } }
\score { \unfoldRepeats \new Staff { \set Staff.midiInstrument = "violin" \whole } \midi { \tempo 4=186 } }
