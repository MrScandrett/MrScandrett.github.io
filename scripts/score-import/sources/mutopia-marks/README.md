# Mutopia sources for slurs and pedal

Original files, downloaded 2026-12-22, that `add-marks.mjs` read marks from. Folder names are Mutopia piece numbers; each
file carries its own license. Before compiling with `../../dump.ly`: run `convert-ly -e` and change `-|` to `-!`. Also:

- 900 (Eine kleine Nachtmusik): delete `\deprecatedcresc` / `\deprecatedendcresc`; import with `--min=60`.
- 2074 (Claro de luna): the `%` comment inside the `capo` Scheme function must start with `;`.
- 1732 (Messiah): one number at a time, through `../handel/more-wip/scripts/messiah_wrap.py`.
- 810 (Recuerdos): not used; it stretches bars to fit ornaments, so it doesn't line up.

| Number | Scores | From |
|---|---|---|
| 61 | bach-invention-8 | https://www.mutopiaproject.org/ftp/BachJS/BWV779/bach-invention-08/bach-invention-08.ly |
| 470 | chopin-prelude-7 | https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-7/Chop-28-7-lys.zip |
| 2080 | tchaikovsky-old-french-song | https://www.mutopiaproject.org/ftp/TchaikovskyPI/O39/16OldFrenchSong/16OldFrenchSong.ly |
| 1806 | tchaikovsky-wooden-soldiers | https://www.mutopiaproject.org/ftp/TchaikovskyPI/O39/05MarchOfTheWoodenSoldiers/05MarchOfTheWoodenSoldiers.ly |
| 263 | joplin-entertainer | https://www.mutopiaproject.org/ftp/JoplinS/entertainer/entertainer.ly |
| 931 | beethoven-fur-elise | https://www.mutopiaproject.org/ftp/BeethovenLv/WoO59/fur_Elise_WoO59/fur_Elise_WoO59.ly |
| 595 | beethoven-symphony-7-allegretto | https://www.mutopiaproject.org/ftp/BeethovenLv/O92/Symphony7_2/Symphony7_2-lys.zip |
| 276 | beethoven-moonlight-1, beethoven-moonlight-2, beethoven-moonlight-3 | https://www.mutopiaproject.org/ftp/BeethovenLv/O27/moonlight/moonlight-lys.zip |
| 941 | beethoven-symphony-5-1 | https://www.mutopiaproject.org/ftp/BeethovenLv/O67/Symphony5_1/Symphony5_1-lys.zip |
| 5 | bach-prelude-c-major | https://www.mutopiaproject.org/ftp/BachJS/BWV846/wtk1-prelude1/wtk1-prelude1.ly |
| 517 | bach-cello-prelude | https://www.mutopiaproject.org/ftp/BachJS/BWV1007/bwv1007/bwv1007-lys.zip |
| 998 | mozart-sonata-facile | https://www.mutopiaproject.org/ftp/MozartWA/KV545/K545-1/K545-1.ly |
| 468 | chopin-prelude-4 | https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-4/Chop-28-4.ly |
| 472 | chopin-prelude-20 | https://www.mutopiaproject.org/ftp/ChopinFF/O28/Chop-28-20/Chop-28-20.ly |
| 108 | mozart-turkish-march | https://www.mutopiaproject.org/ftp/MozartWA/KV331/KV331_3_RondoAllaTurca/KV331_3_RondoAllaTurca-lys.zip |
| 900 | mozart-eine-kleine-1 | https://www.mutopiaproject.org/ftp/MozartWA/KV525/eine-kleine-nachtmusik-mvt1/eine-kleine-nachtmusik-mvt1-lys.zip |
| 301 | vivaldi-spring-1 | https://www.mutopiaproject.org/ftp/VivaldiA/O8/spring/spring-lys.zip |
| 37 | satie-gymnopedie-1 | https://www.mutopiaproject.org/ftp/SatieE/gymnopedie_1/gymnopedie_1.ly |
| 2035 | satie-gnossienne-1 | https://www.mutopiaproject.org/ftp/SatieE/Gnossienne/no_1/no_1.ly |
| 1778 | debussy-clair-de-lune | https://www.mutopiaproject.org/ftp/DebussyC/L75/debussy_Ste_Bergamesq_Clair/debussy_Ste_Bergamesq_Clair.ly |
| 1777 | debussy-arabesque-1 | https://www.mutopiaproject.org/ftp/DebussyC/L66/debussy_Arabesque_1/debussy_Arabesque_1.ly |
| 391 | mozart-duet-menuetto | https://www.mutopiaproject.org/ftp/MozartWA/KV487/no2/no2-lys.zip |
| 810 | tarrega-recuerdos | https://www.mutopiaproject.org/ftp/TarregaF/recuerdos/recuerdos-lys.zip |
| 2074 | tarrega-claro-de-luna | https://www.mutopiaproject.org/ftp/TarregaF/claro-de-luna/claro-de-luna.ly |
| 2103 | tarrega-lagrima-duo | https://www.mutopiaproject.org/ftp/TarregaF/lagrima-duo/lagrima-duo.ly |
| 351 | vivaldi-winter-2 | https://www.mutopiaproject.org/ftp/VivaldiA/O8/winter/winter-lys.zip |
| 336 | vivaldi-summer-3 | https://www.mutopiaproject.org/ftp/VivaldiA/O8/summer/summer-lys.zip |
| 2047 | pachelbel-canon | https://www.mutopiaproject.org/ftp/PachelbelJ/Canon_per_3_Violini_e_Basso/Canon_per_3_Violini_e_Basso-lys.zip |
| 504 | schumann-traumerei | https://www.mutopiaproject.org/ftp/SchumannR/O15/SchumannOp15No07/SchumannOp15No07.ly |
| 459 | handel-hallelujah | https://www.mutopiaproject.org/ftp/HandelGF/hallelujah/hallelujah-lys.zip |
| 162 | handel-air | https://www.mutopiaproject.org/ftp/HandelGF/Aylesford/13-air/13-air.ly |
| 151 | handel-gavotte | https://www.mutopiaproject.org/ftp/HandelGF/Aylesford/03-gavotte/03-gavotte.ly |
| 98 | handel-sonatina | https://www.mutopiaproject.org/ftp/HandelGF/HWV585/sonatina-in-b-flat-major/sonatina-in-b-flat-major.ly |
| 2000 | paganini-caprice-24 | https://www.mutopiaproject.org/ftp/PaganiniN/O1/Caprice_24/Caprice_24.ly |
| 1732 | handel-messiah-overture-1, handel-messiah-overture-2, handel-every-valley, handel-for-unto-us, handel-pifa, handel-glory-to-god, handel-he-shall-feed, handel-redeemer, handel-amen | https://www.mutopiaproject.org/ftp/HandelGF/HWV56/Messiah/Messiah-lys.zip |
| 1310 | handel-atalanta-gavotta | https://www.mutopiaproject.org/ftp/HandelGF/HWV35/Gavotta/Gavotta.ly |
| 1315 | handel-deidamia-march | https://www.mutopiaproject.org/ftp/HandelGF/HWV42/Marche/Marche.ly |
| 154 | handel-impertinence | https://www.mutopiaproject.org/ftp/HandelGF/Aylesford/06-impertinence/06-impertinence.ly |
| 150 | handel-entree | https://www.mutopiaproject.org/ftp/HandelGF/Aylesford/02-entree/02-entree.ly |
| 157 | handel-menuet-1 | https://www.mutopiaproject.org/ftp/HandelGF/Aylesford/09-menueti/09-menueti.ly |
| 158 | handel-menuet-2 | https://www.mutopiaproject.org/ftp/HandelGF/Aylesford/10-menuetii/10-menuetii.ly |
| 167 | handel-passepied | https://www.mutopiaproject.org/ftp/HandelGF/Aylesford/18-passepied/18-passepied.ly |
| 165 | handel-air-variations | https://www.mutopiaproject.org/ftp/HandelGF/Aylesford/16-airmitvar/16-airmitvar.ly |
