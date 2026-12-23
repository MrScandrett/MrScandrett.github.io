\header {
	title = "Antioch"
	composer = "George Frederick Handel & Lowell Mason (1792-1872)"
	mutopiatitle = "Antioch (hymntune)"
	mutopiacomposer = "HandelGF"
	mutopiainstrument = "Voice (SATB)"
	copyright = "Public Domain"
	date = ""
	maintainer = "Steve Dunlop"
	maintainerWeb = "http://www.nerstrand.net"
	maintainerEmail = "music@nerstrand.net"
	style = "Hymn"
	source = "www.cyberhymnal.org"
	lastupdated = "2008/1/12"
 footer = "Mutopia-2008/01/13-1223"
 tagline = \markup { \override #'(box-padding . 1.0) \override #'(baseline-skip . 2.7) \box \center-align { \small \line { Sheet music from \with-url #"http://www.MutopiaProject.org" \line { \teeny www. \hspace #-1.0 MutopiaProject \hspace #-1.0 \teeny .org \hspace #0.5 } • \hspace #0.5 \italic Free to download, with the \italic freedom to distribute, modify and perform. } \line { \small \line { Typeset using \with-url #"http://www.LilyPond.org" \line { \teeny www. \hspace #-1.0 LilyPond \hspace #-1.0 \teeny .org } by \maintainer \hspace #-1.0 . \hspace #0.5 Reference: \footer } } \line { \teeny \line { This sheet music has been placed in the public domain by the typesetter, for details see: \hspace #-0.5 \with-url #"http://creativecommons.org/licenses/publicdomain" http://creativecommons.org/licenses/publicdomain } } } }
}
\version "2.10.10"
% #(set-default-paper-size "letter")

Soprano = { \time 2/4 { \key d \major d''4 cis''8. b'16 a'4. g'8 fis'4 e' d'4. a'8 b'4. b'8 cis''4. cis''8 d''4. d''8 d'' cis'' b' a' a'8. g'16 a'8 d'' d'' cis'' b' a' a'8. g'16 fis'8 fis' fis' fis' fis' fis'16 g' a'4. g'16 fis' e'8 e' e' e'16 fis' g'4. fis'16 e' d'8 d''4 b'8 a'8. g'16 fis'8 g' fis'4 e' d'2  \bar "|." } }
Alto = { { \key d \major fis'4 a'8. g'16 fis'4. e'8 d'4 cis' d'4. a'8 g'4. g'8 e'4. e'8 fis'4. fis'8 fis' a' g' fis' fis'8. e'16 fis'8 fis' fis' a' g' fis' fis'8. e'16 d'8 d' d' d' d' d'16 e' fis'4. e'16 d' cis'8 cis' cis' cis'16 d' e'4. d'16 cis' d'8 fis'4 g'8 fis'8. e'16 d'8 e' d'4 cis' d'2  \bar "|." } }
Tenor = { { \key d \major d'4 d'8. d'16 d'4. b8 a4. a,8 fis4. d'8 d'4. d'8 a4. a8 a4. a8 a4 d' d' a8 a a4 d' d' a8 r2 a8 a a a a a2 a8 a a a fis a4 d'8 d'4. b8 a4 a8 g fis2  \bar "|." } }
Bass = { { \key d \major d4 d8. d16 d4. g,8 a,2 d4. fis8 g4. g8 a4. a8 d4. d8 d4 d d4. d8 d4 d d4. r2 d8 d d d d a4. ( a, ) a,8 a, d4. d8 d4. g,8 a,4 a, d2  \bar "|." } }



\score {
  \new ChoirStaff <<
    \new Staff = upper << \new Voice { \voiceOne \Soprano } \new Voice { \voiceTwo \Alto } >>
    \new Staff = lower << \clef bass \new Voice { \voiceOne \Tenor } \new Voice { \voiceTwo \Bass } >>
  >>
  \layout { }
  \midi { }
}
