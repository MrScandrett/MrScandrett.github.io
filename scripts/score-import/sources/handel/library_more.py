"""Performance metadata for the verified Mutopia imports. Read by library.py."""
strings = [('Violin I', 'violin'), ('Violin II', 'violin'), ('Viola', 'viola')]
bass = [('Continuo', 'cello')]
trumpets = [('Trumpet I', 'trumpet'), ('Trumpet II', 'trumpet')]
drums = [('Timpani', 'timpani')]
choir = list(zip(['Soprano', 'Alto', 'Tenor', 'Bass'], CHOIR))
hands = [('Right hand', 'piano'), ('Left hand', 'piano')]
more_groups = {'messiah': [], 'opera': [], 'keyboard': []}


def add(group, slug, title, key, bpm, parts, edition, passages):
    sid = 'handel-' + slug
    more_groups[group].append(sid)
    credit, license = {
        'messiah': ('Nicolas Sceaux', 'CC BY 3.0'),
        'opera': ('Björn Sothmann', 'CC BY-SA 3.0'),
        'keyboard': ('Bas Wassink · Aylesford Pieces', 'Public domain'),
    }[group]
    url = MUT + '/cgibin/piece-info.cgi?id=' + str(edition)
    meta = dict(title=title, subtitle={'messiah': 'Messiah · HWV 56', 'opera': 'Opera orchestra',
                'keyboard': 'Aylesford Pieces · keyboard'}[group], keyName=key, tempo=bpm,
                tempoText=f'Practice ♩ = {bpm}', instrument=parts[0][1], grand=parts == hands,
                staves=parts, sections=[], guide=[],
                source=dict(label=f'Mutopia Project · {credit} · edition {edition}, adapted for playback',
                            license=license, url=url, full=url, fullLabel='Printed score and edition details (Mutopia)'))
    for bars, name, prompt in passages:
        meta['sections'].append((int(bars.split('-')[0]), name, name))
        meta['guide'].append((bars, prompt))
    META[sid] = meta


def messiah(slug, title, key, bpm, parts, passages):
    add('messiah', slug, title, key, bpm, parts, 1732, passages)


messiah('messiah-overture-1', 'Sinfonia I · Grave', 'E minor', 56, strings + bass,
        [('1-13', 'Grave', 'Tap a steady pulse under the long–short dotted figures. Follow the bass through the two endings.')])
messiah('messiah-overture-2', 'Sinfonia II · Allegro moderato', 'E minor', 100, strings + bass,
        [('14-98', 'Allegro moderato', 'Sing the first violin’s opening figure. Mark each entrance as another part picks up the same idea.')])
messiah('every-valley', 'Every valley shall be exalted', 'E major', 88, strings + [('Tenor', 'clarinet')] + bass,
        [('1-25', 'Strings and tenor', 'Learn the violin tune in bars 1–9, then listen for the tenor’s answer.'),
         ('26-75', 'Word painting', 'Trace the zigzag on “crooked” at bar 27 and the held note on “straight” at bar 28.'),
         ('76-84', 'Ritornello', 'Compare the final nine bars with the opening violin tune.')])
messiah('for-unto-us', 'For unto us a child is born', 'G major', 96, strings + choir + bass,
        [('1-32', 'Imitative entrances', 'Follow soprano at 7, tenor at 12, alto at 18 and bass at 19.'),
         ('33-99', 'Wonderful, Counsellor', 'Listen for the voices striking the titles together at bars 33, 49, 68 and 85.')])
messiah('pifa', 'Pifa · Pastoral Symphony', 'C major', 72, [('Violins I / III', 'violin'), ('Violin II / viola', 'violin')] + bass,
        [('1-22', 'Pastoral dance', 'Count four groups of three eighth notes. Follow the sustained bass and the return to the opening at the da capo.')])
messiah('glory-to-god', 'Glory to God', 'D major', 96, trumpets + strings + choir + bass,
        [('1-42', 'Glory and peace', 'Compare the high “Glory” with the low “and peace on earth” at bars 5–7 and 14–16.'),
         ('43-49', 'Orchestral close', 'Track which instruments drop out as the strings fade.')])
messiah('he-shall-feed', 'He shall feed his flock', 'F major → B♭ major', 72, strings + [('Alto / soprano', 'clarinet')] + bass,
        [('0-24', 'Alto', 'Rock the pulse in groups of three eighth notes under the alto’s phrase.'),
         ('25-56', 'Soprano', 'Compare the new entrance with the alto melody. The tune moves up into B♭ major.')])
messiah('redeemer', 'I know that my Redeemer liveth', 'E major', 60, [('Violins', 'violin'), ('Soprano', 'clarinet')] + bass,
        [('1-17', 'Violin introduction', 'Hum the violin line before the voice enters.'),
         ('18-118', 'Soprano', 'Compare the first vocal entrance with the passage on “worms destroy” at bar 75.'),
         ('119-164', 'Christ risen', 'Follow the returning voice and the closing violin phrase from bar 154.')])
messiah('amen', 'Amen', 'D major', 72, [('Trumpets', 'trumpet')] + drums + strings + choir + [('Continuo', 'piano')],
        [('1-20', 'Fugue subject', 'Sing the bass subject, then catch it in tenor at 6, alto at 11 and soprano at 16.'),
         ('21-84', 'Orchestral entries', 'Listen to the strings alone, then hear the trumpets and timpani enter at bar 31.'),
         ('85-88', 'Final cadence', 'Count the silence at bar 85 before the broad final chords.')])
add('opera', 'atalanta-gavotta', 'Gavotta from Atalanta', 'D major', 104, trumpets + [('Trumpet III', 'trumpet')] + drums, 1310,
    [('0-14', 'Gavotta', 'Count the two pickup beats. Compare the moving first trumpet with the two pitches in the timpani.')])
add('opera', 'deidamia-march', 'March from Deidamia', 'D major', 96, trumpets + drums + strings + bass, 1315,
    [('1-16', 'Alternating groups', 'Compare brass in bars 1–4 and 9–12 with strings in 5–8 and 13–16.'),
     ('17-20', 'Full ensemble', 'Hear the two groups join for the final four bars.')])

for slug, title, key, bpm, edition, bars, prompt in [
    ('impertinence', 'Impertinence', 'G minor', 88, 154, '0-21', 'Play the pickup alone. Listen for the delayed entry of the bass and try the final turn slowly.'),
    ('entree', 'Entrée', 'G minor', 76, 150, '0-20', 'Trace the rising bass against the right hand. At each repeat sign, listen for the pitch where the phrase settles.'),
    ('menuet-1', 'Menuet I', 'D minor', 80, 157, '1-17', 'Count the three eighth notes in each bar. Compare the last chord in the first and second endings.'),
    ('menuet-2', 'Menuet II · Trio', 'D major', 96, 158, '1-26', 'Compare the opening F♯ with the F natural in Menuet I. Keep three quarter-note beats beneath the right hand.'),
    ('passepied', 'Passepied', 'A major', 84, 167, '0-17', 'Start on the short pickup. Sing the upper line, then bring back the left hand and hear where their accents meet.'),
    ('air-variations', 'Air mit Variationen', 'F major', 76, 165, '0-42', 'Memorize the pickup and first bass phrase. Follow the bass through the variations while the right-hand surface changes.'),
]:
    add('keyboard', slug, title, key, bpm, hands, edition, [(bars, title, prompt)])
