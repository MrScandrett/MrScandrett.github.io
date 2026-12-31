#include "ScorePerformance.h"
#include "ScoreView.h"
#include "ScoreRhythm.h"
#include "SongSettings.h"
#include "MusicGlyphs.h"

using juce::String;
using juce::var;
using namespace notation;

static juce::Colour tint (juce::uint32 c)    { return juce::Colour (c); }

struct Glyph { juce::Path path; float width = 0; };
static const Glyph& glyph (const String& name)
{
    static std::map<String, Glyph> all;
    if (all.empty()) for (auto& g : musicGlyphs) all[g.name] = { juce::Drawable::parseSVGPath (g.path), g.width / 250 };
    const auto it = all.find (name);
    jassert (it != all.end());
    static const Glyph none;
    return it == all.end() ? none : it->second;
}
static void stamp (juce::Graphics& g, const String& name, float x, float y, float space)
{
    g.fillPath (glyph (name).path, juce::AffineTransform::scale (space / 250).translated (x, y));
}
static String headOf (const Value& v, bool cross)    { return cross ? "headX" : v.base >= 96 ? "headWhole" : v.base >= 48 ? "headHalf" : "headBlack"; }

/** A tool that shows a music symbol. Its name is its words, for VoiceOver and the tip. */
struct ScoreView::Symbol : juce::Button
{
    Symbol (const String& name, std::vector<String> list, float up = 0) : Button (name), glyphs (std::move (list)), raise (up)
    {
        setTooltip (name);
        setTitle (name);
        setWantsKeyboardFocus (false);
    }
    void paintButton (juce::Graphics& g, bool over, bool down) override
    {
        const bool on = getToggleState();
        getLookAndFeel().drawButtonBackground (g, *this, findColour (on ? juce::TextButton::buttonOnColourId : juce::TextButton::buttonColourId), over, down);
        g.setColour (findColour (on ? juce::TextButton::textColourOnId : juce::TextButton::textColourOffId).withMultipliedAlpha (isEnabled() ? 1.0f : 0.4f));
        constexpr float sp = 6.2f;
        const float middle = (float) getWidth() / 2, y = (float) getHeight() / 2 + raise * sp;
        if (stem)
        {
            const float w = glyph (glyphs[0]).width * sp, x = middle - w / 2 - (glyphs.size() > 1 ? 2.0f : 0.0f);
            stamp (g, glyphs[0], x, y, sp);
            g.fillRect (x + w - 1.1f, y - 3.2f * sp, 1.1f, 3.2f * sp);
            if (glyphs.size() > 1) stamp (g, glyphs[1], x + w - 1.1f, y - 3.2f * sp, sp);
            return;
        }
        float all = 0;
        for (auto& n : glyphs) all += glyph (n).width * sp;
        float x = middle - all / 2;
        for (auto& n : glyphs) { stamp (g, n, x, y, sp); x += glyph (n).width * sp; }
    }
    std::vector<String> glyphs;
    float raise;
    bool stem = false;
};

//==============================================================================
/** The page itself, inside a viewport. */
struct ScoreView::Sheet : juce::Component, juce::SettableTooltipClient
{
    juce::Array<var> phrase; // Local to this score window.
    // All score controls operate the same transport as the main window.
    struct Transport : juce::Component
    {
        ScoreView& v;
        Session& session;
        juce::TextButton home {"Start"}, back {"Prev bar"}, play {"Play"}, stop {"Stop"}, next {"Next bar"}, here {"From note"}, loop {"Loop"};
        juce::Label position;
        double origin = -1;
        bool locked() const { return session.isRecording() || session.isExporting(); }
        double now() const { return session.position() / session.song.secondsPerBeat(); }
        double marker() const
        {
            if (v.sheet->full) return 0;
            return v.clipStart + (v.chosen.empty() ? (v.cursor >= v.clipLength ? 0. : v.cursor) : v.startOf (v.targets().front()));
        }
        void seek (double beat)
        {
            if (locked()) return;
            v.hush();
            origin = std::max (0.,beat);
            session.setPosition (origin * session.song.secondsPerBeat());
            v.showPlayhead (session.position());
            if (v.playhead >= 0) v.reveal (v.playhead);
            sync();
        }
        void toggle (bool fromMarker)
        {
            if (locked()) return;
            v.hush();
            if (fromMarker) seek (marker());
            else if (session.isPlaying())
            {
                const double paused = session.position();
                session.stop();
                session.setPosition (paused);
                sync();
                return;
            }
            else if (! v.sheet->full && (now() < v.clipStart - 1.e-5 || now() >= v.clipStart + v.clipLength - 1.e-5))
                seek (marker());
            if (origin < 0) origin = now();
            if (! session.isPlaying()) session.play();
            sync();
        }
        void step (int direction)
        {
            scoreRhythm::Map map (session);
            int bar = map.barAt (now());
            if (direction < 0 && now() > map.start (bar) + 0.04) direction = 0;
            seek (map.start (std::max (0,bar + direction)));
        }
        explicit Transport (ScoreView& scoreView) : v (scoreView), session (v.session)
        {
            for (auto* button : { &home,&back,&play,&stop,&next,&here,&loop })
            {
                addAndMakeVisible (button);
                button->setWantsKeyboardFocus (false);
            }
            addAndMakeVisible (position);
            position.setJustificationType (juce::Justification::centredRight);
            position.setFont (juce::FontOptions (14.0f,juce::Font::bold));
            home.setTooltip ("Go to the beginning of this clip or the full score.");
            back.setTooltip ("Go to this bar’s start or the previous bar.");
            next.setTooltip ("Go to the next bar in the score.");
            play.setTooltip ("Play or pause the studio mix (Space).");
            here.setTooltip ("Start at the selected note or writing cursor. In Full Score start at the beginning (Shift+Space).");
            stop.setTooltip ("Stop and return to the playback start.");
            loop.setTooltip ("Toggle the existing studio loop range for the entire arrangement.");
            home.onClick = [this] { seek (v.clipStart); };
            back.onClick = [this] { step (-1); };
            next.onClick = [this] { step (1); };
            play.onClick = [this] { toggle (false); };
            here.onClick = [this] { toggle (true); };
            stop.onClick = [this]
            {
                if (locked()) return;
                session.stop();
                seek (origin < 0 ? v.clipStart : origin);
            };
            loop.onClick = [this]
            {
                if (locked()) return;
                auto range = session.loop();
                range.on = ! range.on;
                session.setLoop (range);
                sync();
            };
        }
        void resized() override
        {
            auto row = getLocalBounds().reduced (9,6);
            for (auto* b : { &home,&back,&play,&stop,&next,&here,&loop })
            {
                const int width = b == &here ? 108 : b == &back || b == &next ? 82 : 68;
                b->setBounds (row.removeFromLeft (std::min (width, getWidth()/9 + (b == &here ? 15 : 0))).reduced (2,0));
            }
            position.setBounds (row);
        }
        void sync()
        {
            if (v.track < 0 || v.known.isEmpty()) return;
            const bool running = session.isPlaying();
            setEnabled (! locked());
            play.setButtonText (running ? "Pause" : "Play");
            play.setToggleState (running,juce::dontSendNotification);
            here.setButtonText (v.sheet->full ? "Play all" : v.chosen.empty() ? "From cursor" : "From note");
            loop.setToggleState (session.loop().on,juce::dontSendNotification);
            scoreRhythm::Map map (session);
            double beat = std::max (0.,session.heard()/session.song.secondsPerBeat());
            int bar = map.barAt (beat);
            auto m = map.at (bar);
            int pulse = 1 + (int) std::floor ((beat - map.start (bar))*m.unit/4. + 1.e-6);
            String label = "Bar " + String (bar+1) + "   Beat " + String (pulse);
            if (position.getWidth() > 205) label << "    " << m.beats << "/" << m.unit << "    " << String (60./session.song.secondsPerBeat(),1) << " BPM";
            position.setColour (juce::Label::textColourId,tint (theme::now().text));
            position.setText (label,juce::dontSendNotification);
        }
    };
    Transport transport;
    juce::TextButton lead {"Lead Sheet"}, tab {"TAB"}, apply {"Apply"}, advance {"Apply + Next"};
    juce::TextEditor lyric, symbol;
    juce::Label lyricTitle, symbolTitle, hint;
    bool editing = false, hasLyrics = false, hasSymbols = false, hasTab = false;
    struct Position { int string = -1, fret = -1; };
    std::map<int, String> words, symbols;
    std::map<int, std::vector<Position>> frets;
    int unavailable = 0, loaded = -2;
    String savedLyric, savedSymbol;

    void planLead()
    {
        words.clear(); symbols.clear(); frets.clear(); unavailable = 0;
        hasLyrics = hasSymbols = hasTab = false;
        if (full || owner.isDrums()) return;
        hasTab = (bool) owner.score["guitarTab"];
        std::map<int, std::vector<int>> attacks;
        for (int i = 0; i < owner.notes.size(); ++i)
        {
            const int tick = owner.written.start[(size_t) i];
            const auto event = owner.notes[i];
            const auto word = event["lyric"].toString(), chord = event["chordSymbol"].toString();
            if (word.isNotEmpty()) words[tick] = word;
            if (chord.isNotEmpty()) symbols[tick] = chord;
            if (hasTab) attacks[tick].push_back (i);
        }
        hasLyrics = ! words.empty();
        hasSymbols = ! symbols.empty();
        // Standard tuning, top line high E. Reserve ringing strings until their release.
        constexpr int tuning[] = {64,59,55,50,45,40};
        int until[6] {};
        for (auto& [tick, ids] : attacks)
        {
            std::sort (ids.begin(), ids.end(), [&] (int a, int b) { return owner.in[a].pitch > owner.in[b].pitch; });
            for (int id : ids)
            {
                int pitch = owner.in[id].pitch;
                int line = 0;
                while (line < 6 && (until[line] > tick || pitch < tuning[line] || pitch > tuning[line]+24)) ++line;
                if (line == 6) { ++unavailable; frets[tick].push_back ({}); continue; }
                until[line] = std::max (tick+1,owner.written.end[id]);
                frets[tick].push_back ({line,pitch-tuning[line]});
            }
        }
    }

    void loadLead()
    {
        if (full) return;
        const bool ready = ! owner.isDrums() && ! owner.session.isRecording();
        lead.setEnabled (ready); tab.setEnabled (ready);
        tab.setToggleState (hasTab,juce::dontSendNotification);
        const int i = owner.chosen.size() == 1 ? owner.chosen.front() : -1;
        const int tick = i < 0 ? -1 : owner.written.start[(size_t)i];
        const auto text = words.count(tick) ? words.at(tick) : String();
        const auto chord = symbols.count(tick) ? symbols.at(tick) : String();
        if (i != loaded || savedLyric != text || savedSymbol != chord)
        {
            loaded = i; savedLyric = text; savedSymbol = chord;
            lyric.setText (text,false); symbol.setText (chord,false);
        }
        for (juce::Component* c : std::initializer_list<juce::Component*> { &lyric,&symbol,&apply,&advance })
            c->setEnabled (ready && i >= 0);
        String message = i < 0 ? "Select one note on the staff." : "Enter saves and moves to the next onset. Clear a field and apply to remove it.";
        if (hasTab) message << "\nStandard E A D G B E, frets 0–24.";
        if (unavailable) message << "\n!  " << unavailable << " notes need another string or tuning.";
        hint.setText (message,juce::dontSendNotification);
    }

    void saveLead (bool next)
    {
        if (full || owner.session.isRecording() || owner.chosen.size() != 1 || owner.isDrums()) return;
        const int i = owner.chosen.front(), tick = owner.written.start[(size_t)i];
        const auto text = lyric.getText().trim(), chord = symbol.getText().trim();
        if (text != savedLyric || chord != savedSymbol)
        {
            for (int k = 0; k < owner.notes.size(); ++k)
                if (owner.written.start[(size_t) k] == tick)
                {
                    auto* obj = owner.notes[k].getDynamicObject();
                    if (text != savedLyric) obj->removeProperty ("lyric");
                    if (chord != savedSymbol) obj->removeProperty ("chordSymbol");
                }
            auto* obj = owner.notes[i].getDynamicObject();
            if (text != savedLyric && text.isNotEmpty()) obj->setProperty ("lyric",text);
            if (chord != savedSymbol && chord.isNotEmpty()) obj->setProperty ("chordSymbol",chord);
            if (chord.isNotEmpty()) owner.showNames = true;
            owner.commit();
        }
        if (next)
        {
            int best = -1;
            for (int n = 0; n < owner.notes.size(); ++n)
                if (owner.written.start[n] > tick && (best < 0 || owner.written.start[n] < owner.written.start[best]
                    || (owner.written.start[n] == owner.written.start[best] && owner.in[n].pitch > owner.in[best].pitch))) best = n;
            if (best >= 0)
            {
                owner.choose ({best});
                owner.reveal (owner.written.start[best]);
                const auto pt = owner.placeOf (best);
                if (pt.x > owner.view.getWidth()-30 || pt.x < 0)
                    owner.view.setViewPosition (owner.view.getViewPositionX() + (int) pt.x - 80,owner.view.getViewPositionY());
                if (owner.isShowing() && owner.getPeer()) { lyric.grabKeyboardFocus(); lyric.selectAll(); }
                return;
            }
        }
        if (owner.getPeer()) owner.grabKeyboardFocus();
    }
    juce::ComboBox performance, strength;
    void updatePerformance()
    {
        if (full || owner.session.isRecording() || owner.session.isExporting()) return;
        int index = performance.getSelectedId()-1;
        if (index < 0 || index >= (int) std::size(performance38::styles)) return;
        auto* o = owner.score.getDynamicObject();
        if (! o) return;
        o->setProperty ("performance",performance38::styles[index].id);
        o->setProperty ("feel",strength.getSelectedId()/100.);
        owner.commit();
    }
    void showPerformance()
    {
        if (full) return;
        int mode = performance38::styleIndex (owner.score["performance"].toString());
        performance.setSelectedId (mode+1,juce::dontSendNotification);
        strength.setSelectedId (juce::roundToInt (100*SongFile::number(owner.score,"feel",.65)),juce::dontSendNotification);
        bool ready = ! owner.session.isRecording() && ! owner.session.isExporting();
        performance.setEnabled (ready);
        strength.setEnabled (ready && mode > 0);
    }
    juce::ComboBox meter;
    juce::TextButton five { "5:4" }, seven { "7:4" };
    juce::TextButton autoVoice { "Auto" }, upper { "Voice 1" }, lower { "Voice 2" };
    int active = 0;
    std::vector<int> assigned;
    void selectVoice (int voice)
    {
        if (full || owner.session.isRecording()) return;
        active = voice;
        autoVoice.setToggleState (voice == 0, juce::dontSendNotification);
        upper.setToggleState (voice == 1, juce::dontSendNotification);
        lower.setToggleState (voice == 2, juce::dontSendNotification);
        if (owner.writing || owner.chosen.empty()) return;
        bool changed = false;
        for (int i : owner.chosen)
        {
            auto n = owner.notes[i];
            if ((int) n["scoreVoice"] == voice) continue;
            if (voice) n.getDynamicObject()->setProperty ("scoreVoice", voice);
            else n.getDynamicObject()->removeProperty ("scoreVoice");
            changed = true;
        }
        if (changed) owner.commit();
    }
    bool accepts (int i) const
    {
        if (active == 0) return (int) owner.notes[i]["scoreVoice"] == 0;
        return (size_t) i < assigned.size() && assigned[(size_t) i] == active;
    }
    juce::TextButton toggle { "Full Score" };
    bool full = false;
    juce::StringArray labels;
    std::vector<int> groupSizes;
    std::vector<float> signOffset;
    double savedCursor = 0;
    int savedScroll = 0;

    void assemble()
    {
        auto& v = owner;
        auto& session = v.session;
        v.notes.clear(); v.in.clear(); v.score = var(); v.written = Page();
        v.names.clear(); v.found.clear(); labels.clear(); groupSizes.clear();
        v.firstBar = 0;
        v.offset = v.clipStart = 0;
        v.clipLength = session.barLength();
        for (auto* t : session.tracks)
            if (auto* clips = t->json["clips"].getArray())
                for (auto& c : *clips)
                    if (c["notes"].isArray())
                        v.clipLength = std::max (v.clipLength, (double) c["start"] + session.clipLength (c));

        auto& all = v.written;
        int beamBase = 0;
        for (auto* t : session.tracks)
        {
            auto* clips = t->json["clips"].getArray();
            if (! clips) continue;
            const int index = v.notes.size();
            std::vector<In> part;
            std::vector<int> pins;
            Options o;
            o.length = v.clipLength; o.key = v.key;
            o.beats = session.beatsInBar(); o.unit = session.beatUnit();
            bool included = false;
            for (auto& c : *clips)
                if (auto* events = c["notes"].getArray())
                {
                    included = true;
                    auto clef = c["score"]["clef"].toString();
                    if (clef == "grand") o.staff = Staff::grand;
                    else if (o.staff == Staff::automatic)
                        o.staff = clef == "bass" ? Staff::bass : clef == "treble" ? Staff::treble : Staff::automatic;
                    for (auto& event : *events)
                    {
                        const double local = (double) event["start"];
                        const double length = std::min (lengthOf (event), session.clipLength (c) - local);
                        if (length <= 0 || local < 0) continue;
                        if (length < 0.24) o.finest = 3;
                        part.push_back ({ juce::jlimit (0, 127, (int) event["pitch"]), (double) c["start"] + local, length });
                        pins.push_back ((int) event["scoreVoice"]);
                        v.notes.add (event);
                    }
                }
            if (! included) continue;
            if (t->json["instrument"] == "drums" || t->ableton.contains ("Drum")) o.staff = Staff::drums;
            auto page = scoreRhythm::render (part, o, pins, v.notes, index, scoreRhythm::Map (session), 0);
            const int base = (int) all.staves.size();
            auto name = t->json["name"].toString().trim();
            if (name.isEmpty()) name = t->json["instrument"].toString();
            if (name.isEmpty()) name = "Part " + String (base + 1);
            groupSizes.push_back ((int) page.staves.size());
            for (auto staff : page.staves)
            {
                labels.add (name + (page.staves.size() == 2 ? (staff == Staff::bass ? "  LH" : "  RH") : ""));
                all.staves.push_back (staff);
            }
            v.in.insert (v.in.end(), part.begin(), part.end());
            all.start.insert (all.start.end(), page.start.begin(), page.start.end());
            all.end.insert (all.end.end(), page.end.begin(), page.end.end());
            for (int staff : page.staffOf) all.staffOf.push_back (base + staff);
            all.groups = page.groups;
            all.tight += page.tight;
            int next = beamBase;
            for (size_t i = 0; i < page.bars.size(); ++i)
            {
                auto& bar = page.bars[i];
                if (i == all.bars.size()) all.bars.push_back ({ bar.start, bar.length, {} });
                for (auto& piece : bar.pieces)
                {
                    piece.staff += base;
                    for (int& n : piece.notes) n += index;
                    if (piece.beam >= 0) { piece.beam += beamBase; next = std::max (next, piece.beam + 1); }
                    all.bars[i].pieces.push_back (std::move (piece));
                }
            }
            beamBase = next;
        }
        v.layOut();
    }

    explicit Sheet (ScoreView& v) : transport (v), owner (v)    { setTitle ("Sheet music"); }

    int headAt (juce::Point<float> p) const
    {
        int best = -1;
        float far = owner.space * 0.9f;
        for (size_t i = 0; i < owner.heads.size(); ++i)
            if (const float d = owner.heads[i].box.getCentre().getDistanceFrom (p); d < far) { far = d; best = (int) i; }
        return best;
    }

    /** The beat and staff place under the mouse, lined up with the chosen length. */
    bool placeAt (juce::Point<float> p, double& beat, int& staff, int& step) const
    {
        for (auto& s : owner.systems)
        {
            if (p.y < s.top || p.y > s.top + s.height || s.measures.empty()) continue;
            float near = 1.0e9f;
            for (size_t i = 0; i < s.staffY.size(); ++i)
                if (const float d = std::abs (s.staffY[i] - 2 * owner.space - p.y); d < near) { near = d; staff = (int) i; }
            step = owner.bottomStep (staff) + juce::roundToInt ((s.staffY[(size_t) staff] - p.y) / (owner.space / 2));
            for (auto& m : s.measures)
            {
                if (p.x > m.right && &m != &s.measures.back()) continue;
                auto& bar = owner.written.bars[(size_t) m.bar];
                for (auto& c : m.columns)                                       // on a note that is there already
                    if (std::abs (c.x + owner.space * 0.6f - p.x) < owner.space) { beat = c.tick / 24.0; return true; }
                double tick = bar.start;
                for (size_t c = 0; c < m.columns.size(); ++c)
                {
                    const float x0 = m.columns[c].x, x1 = c + 1 < m.columns.size() ? m.columns[c + 1].x : m.right;
                    const int t1 = c + 1 < m.columns.size() ? m.columns[c + 1].tick : bar.start + bar.length;
                    if (p.x >= x0) tick = m.columns[c].tick + (t1 - m.columns[c].tick) * juce::jlimit (0.0f, 1.0f, (p.x - x0) / juce::jmax (1.0f, x1 - x0));
                }
                const int grid = owner.value.triplet ? 8 : juce::jmin (24, owner.value.base);
                beat = (bar.start + juce::jlimit (0, bar.length - grid, (int) std::floor ((tick - bar.start) / grid + 0.35) * grid)) / 24.0;
                return true;
            }
        }
        return false;
    }

    void mouseMove (const juce::MouseEvent& e) override
    {
        if (full) { setTooltip ("Click to seek, then press Space to play."); setMouseCursor (juce::MouseCursor::PointingHandCursor); return; }
        const int h = headAt (e.position);
        String tip;
        if (h >= 0)
        {
            const int n = owner.heads[(size_t) h].note;
            tip = owner.isDrums() ? juce::MidiMessage::getRhythmInstrumentName (owner.in[(size_t) n].pitch) : spell (owner.in[(size_t) n].pitch, owner.key).sign() + String (owner.in[(size_t) n].pitch / 12 - 1);
            for (auto& f : owner.found) if (f.note == n) tip << "\n" << f.words;
        }
        if (tip != getTooltip()) setTooltip (tip);
        setMouseCursor (owner.writing && h < 0 ? juce::MouseCursor::CrosshairCursor : h >= 0 ? juce::MouseCursor::PointingHandCursor : juce::MouseCursor::NormalCursor);
        const auto was = std::exchange (ghost, owner.writing && h < 0);
        if (ghost) { double beat; ghost = placeAt (e.position, beat, ghostStaff, ghostStep); ghostBeat = beat; }
        if (was || ghost) repaint();
    }
    void mouseExit (const juce::MouseEvent&) override    { if (std::exchange (ghost, false)) repaint(); }

    void mouseDown (const juce::MouseEvent& e) override
    {
        owner.grabKeyboardFocus();
        if (owner.onTouch) owner.onTouch();
        dragging = -1; moved = 0; box = {};
        if (owner.session.isRecording()) return;
        if (full || e.mods.isAltDown())
        {
            choosing = false;
            double beat = 0; int staff = 0, step = 0;
            if (placeAt (e.position,beat,staff,step))
            {
                const int hit = headAt (e.position);
                transport.seek (hit >= 0 ? owner.clipStart + owner.in[(size_t) owner.heads[(size_t) hit].note].start
                                         : owner.clipStart + std::max (0.,beat-owner.offset));
            }
            return;
        }
        const int h = headAt (e.position);
        if (h >= 0)
        {
            const int n = owner.heads[(size_t) h].note;
            auto list = owner.chosen;
            const auto at = std::find (list.begin(), list.end(), n);
            if (e.mods.isShiftDown() || e.mods.isCommandDown()) { if (at == list.end()) list.push_back (n); else list.erase (at); }
            else if (at == list.end()) list = { n };
            owner.choose (list);
            owner.hear ({ owner.in[(size_t) n].pitch });
            dragging = n;
            return;
        }
        double beat = 0; int staff = 0, step = 0;
        if (owner.writing || e.getNumberOfClicks() > 1)
        {
            if (! placeAt (e.position, beat, staff, step)) return;
            const double at = beat - owner.offset;
            if (at < -1.0e-6 || at >= owner.clipLength - 1.0e-6) return;
            int pitch = owner.isDrums() ? drumAt (step) : pitchAt (step, owner.key);
            if (owner.alterNext && ! owner.isDrums()) pitch = naturalPitch (step) + (owner.sharpen == 2 ? 0 : owner.sharpen);
            else if (owner.key.snap && ! owner.isDrums() && ! e.mods.isAltDown()) pitch = owner.key.nearest (pitch);
            bool there = false;
            for (size_t i = 0; i < owner.in.size(); ++i) there |= owner.written.start[i] == juce::roundToInt (beat * 24) && owner.written.staffOf[i] == staff;
            return owner.write (pitch, at, there, staff);
        }
        owner.choose ({});
        if (placeAt (e.position, beat, staff, step)) { owner.cursor = juce::jlimit (0.0, owner.clipLength, beat - owner.offset); owner.session.setPosition ((owner.clipStart + owner.cursor) * owner.session.song.secondsPerBeat()); }
        choosing = true;
    }

    void mouseDrag (const juce::MouseEvent& e) override
    {
        if (choosing && e.getDistanceFromDragStart() > 4)
        {
            box = juce::Rectangle<float> (e.mouseDownPosition, e.position);
            std::vector<int> list;
            for (auto& h : owner.heads) if (box.intersects (h.box) && std::find (list.begin(), list.end(), h.note) == list.end()) list.push_back (h.note);
            owner.choose (list);
            return;
        }
        if (dragging < 0 || owner.isDrums()) return;
        const int by = juce::roundToInt (-e.getDistanceFromDragStartY() / (owner.space / 2));
        if (by == moved) return;
        const int n = dragging, change = by - moved;
        moved = by;
        // Shown as it goes, kept when the mouse is let go: one undo step for the whole drag.
        for (const int i : owner.targets()) owner.notes[i].getDynamicObject()->setProperty ("pitch", stepwise ((int) owner.notes[i]["pitch"], change, owner.key));
        owner.work();
        owner.hear ({ (int) owner.notes[n]["pitch"] });
    }

    void mouseUp (const juce::MouseEvent&) override
    {
        if (std::exchange (choosing, false)) { box = {}; repaint(); }
        if (dragging >= 0 && moved != 0) owner.commit();
        dragging = -1;
    }
    void mouseWheelMove (const juce::MouseEvent& e, const juce::MouseWheelDetails& w) override    { owner.mouseWheelMove (e, w); }

    void paint (juce::Graphics&) override;

    ScoreView& owner;
    int dragging = -1, moved = 0;
    bool choosing = false, ghost = false;
    double ghostBeat = 0;
    int ghostStaff = 0, ghostStep = 0;
    juce::Rectangle<float> box;
};

//==============================================================================
/** Beside the page: what the theory check found, and chords that could come next. */
struct ScoreView::Helper : juce::Component
{
    struct Card : juce::Component
    {
        Card (Helper& h, int i) : owner (h), index (i)
        {
            fixButton.setWantsKeyboardFocus (false);
            fixButton.onClick = [this] { owner.view.fix (index); };
            addChildComponent (fixButton);
        }
        const Finding& finding() const    { return owner.view.found[(size_t) index]; }
        int heightFor (int width) const
        {
            juce::TextLayout l;
            l.createLayout (text(), (float) width - 16);
            return (int) std::ceil (l.getHeight()) + 28 + (finding().fix.isNotEmpty() ? 30 : 0);
        }
        juce::AttributedString text() const
        {
            juce::AttributedString a;
            a.append (finding().words, juce::FontOptions (13.0f), tint (theme::now().text));
            return a;
        }
        void resized() override
        {
            fixButton.setVisible (finding().fix.isNotEmpty());
            fixButton.setButtonText (finding().fix);
            fixButton.setBounds (8, getHeight() - 32, juce::jmin (150, getWidth() - 16), 24);
        }
        void paint (juce::Graphics& g) override
        {
            const auto& t = theme::now();
            g.setColour (tint (t.raised));
            g.fillRect (getLocalBounds());
            g.setColour (tint (t.line));
            g.drawRect (getLocalBounds());
            g.setColour (tint (t.accent).interpolatedWith (tint (t.text), 0.35f));
            g.setFont (juce::FontOptions (12.0f, juce::Font::bold));
            const int bar = scoreRhythm::Map (owner.view.session).barAt (owner.view.clipStart - owner.view.offset + finding().beat) + 1;
            g.drawText (finding().kind + (finding().note >= 0 ? ", bar " + String (bar) : String()), getLocalBounds().reduced (8, 5).withHeight (15), juce::Justification::centredLeft);
            juce::TextLayout l;
            l.createLayout (text(), (float) getWidth() - 16);
            l.draw (g, getLocalBounds().toFloat().reduced (8, 0).withTrimmedTop (22));
        }
        void mouseDown (const juce::MouseEvent&) override
        {
            if (const int n = finding().note; n >= 0) { owner.view.choose ({ n }); owner.view.reveal (owner.view.written.start[(size_t) n]); owner.view.hear ({ owner.view.in[(size_t) n].pitch }); }
        }
        Helper& owner;
        const int index;
        juce::TextButton fixButton;
    };

    explicit Helper (ScoreView& v) : view (v)
    {
        addAndMakeVisible (list);
        list.setViewedComponent (&holder, false);
        list.setScrollBarsShown (true, false);
        list.setScrollBarThickness (8);
    }

    void refresh()
    {
        cards.clear();
        for (int i = 0; i < (int) juce::jmin ((size_t) 40, view.found.size()); ++i) holder.addAndMakeVisible (cards.add (new Card (*this, i)));

        Chord last;
        const double here = view.cursor + view.offset;
        for (auto& n : view.names) if (n.beat < here + 1.0e-6 || ! last.found()) last = n.chord;
        after = view.isDrums() ? std::vector<Next>() : notation::after (last, view.key);
        came = notation::name (last, view.key);
        chords.clear();
        for (auto& n : after)
        {
            auto* b = chords.add (new juce::TextButton (n.name + "   " + n.roman));
            b->setTooltip (n.why + ". Click to write it at the marker, one bar long.");
            b->setWantsKeyboardFocus (false);
            b->onClick = [this, next = n] { view.addChord (next); };
            addAndMakeVisible (b);
        }
        resized();
        repaint();
    }

    void resized() override
    {
        auto r = getLocalBounds().reduced (10);
        if (! chords.isEmpty())
        {
            auto low = r.removeFromBottom ((chords.size() + 1) / 2 * 32);
            for (int i = 0; i < chords.size(); ++i)
                chords[i]->setBounds (juce::Rectangle<int> (low.getX() + i % 2 * (low.getWidth() + 4) / 2, low.getY() + i / 2 * 32, (low.getWidth() - 4) / 2, 28));
            nextTitle = r.removeFromBottom (38);
        }
        else nextTitle = {};
        title = r.removeFromTop (24);
        list.setBounds (r);
        int y = 0;
        for (int pass = 0; pass < 2; ++pass)                    // the second time knowing whether there is a scroll bar
        {
            const int width = list.getWidth() - (y > list.getHeight() ? 10 : 0);
            y = 0;
            for (auto* c : cards) { const int h = c->heightFor (width); c->setBounds (0, y, width, h); y += h + 6; }
            holder.setSize (width, y);
        }
    }

    void paint (juce::Graphics& g) override
    {
        const auto& t = theme::now();
        g.fillAll (tint (t.panel));
        g.setColour (tint (t.line));
        g.fillRect (0, 0, 1, getHeight());
        g.setColour (tint (t.text));
        g.setFont (juce::FontOptions (15.0f, juce::Font::bold));
        g.drawText ("Theory check", title, juce::Justification::centredLeft);
        if (cards.isEmpty())
        {
            g.setColour (tint (t.quiet));
            g.setFont (juce::FontOptions (13.0f));
            g.drawFittedText (view.isDrums() ? "Rhythms are checked here. Nothing to point out." : "Nothing to point out: every note fits " + view.key.name() + ".", list.getBounds().withHeight (40), juce::Justification::topLeft, 3);
        }
        if (! nextTitle.isEmpty())
        {
            g.setColour (tint (t.text));
            g.setFont (juce::FontOptions (14.0f, juce::Font::bold));
            g.drawText (came.isNotEmpty() ? "After " + came + ", try" : "Chords to start with", nextTitle.withTrimmedBottom (4), juce::Justification::bottomLeft);
        }
    }

    ScoreView& view;
    juce::Viewport list;
    juce::Component holder;
    juce::OwnedArray<Card> cards;
    juce::OwnedArray<juce::TextButton> chords;
    std::vector<Next> after;
    String came;
    juce::Rectangle<int> title, nextTitle;
};

//==============================================================================
ScoreView::ScoreView (Session& s) : session (s), sheet (std::make_unique<Sheet> (*this)), helper (std::make_unique<Helper> (*this))
{
    setWantsKeyboardFocus (true);
    addAndMakeVisible (view);
    view.setViewedComponent (sheet.get(), false);
    view.setScrollBarsShown (true, true);
    addAndMakeVisible (*helper);
    int voiceIndex = 0;
    for (auto* button : { &sheet->autoVoice, &sheet->upper, &sheet->lower })
    {
        addAndMakeVisible (button);
        button->setWantsKeyboardFocus (false);
        button->setTooltip ("Assign selected notes or choose the writing voice. V cycles voices. Auto removes assignments from selected notes.");
        button->onClick = [this, voice = voiceIndex++] { sheet->selectVoice (voice); };
    }
    sheet->selectVoice (0);
    for (auto* button : { &sheet->five, &sheet->seven })
    {
        addAndMakeVisible (button);
        button->setWantsKeyboardFocus (false);
        const int count = button == &sheet->five ? 5 : 7;
        button->setTooltip ("Select one quarter note on a quarter beat to divide it into " + String (count) + " equal notes.");
        button->onClick = [this,count] { divideQuarter (count); };
    }
    addAndMakeVisible (sheet->meter);
    sheet->meter.setTitle ("Score meter from this bar");
    sheet->meter.setTooltip ("Change notation from the current bar across all parts. The transport grid keeps its base meter.");
    for (int i = 0; i < (int) std::size (SongSettings::sigs); ++i)
        sheet->meter.addItem (String (SongSettings::sigs[i][0]) + "/" + String (SongSettings::sigs[i][1]), i+1);
    sheet->meter.addItem ("Remove change", 100);
    sheet->meter.onChange = [this]
    {
        int i = sheet->meter.getSelectedId();
        sheet->meter.setSelectedId (0, juce::dontSendNotification);
        if (i == 100) meterHere (0,0);
        else if (i > 0) meterHere (SongSettings::sigs[i-1][0], SongSettings::sigs[i-1][1]);
    };
    for (auto* b : { &sheet->lead, &sheet->tab, &sheet->apply, &sheet->advance })
    {
        addAndMakeVisible (b);
        b->setWantsKeyboardFocus (false);
    }
    for (auto* label : { &sheet->lyricTitle,&sheet->symbolTitle,&sheet->hint })
    {
        addAndMakeVisible (label);
        label->setJustificationType (juce::Justification::topLeft);
        label->setFont (juce::FontOptions (13.0f));
    }
    sheet->lyricTitle.setText ("Lyric or syllable",juce::dontSendNotification);
    sheet->symbolTitle.setText ("Chord symbol",juce::dontSendNotification);
    for (auto* field : { &sheet->lyric, &sheet->symbol })
    {
        addAndMakeVisible (field);
        field->setMultiLine (false);
        field->setInputRestrictions (field == &sheet->lyric ? 36 : 18);
        field->setTitle (field == &sheet->lyric ? "Lyric" : "Chord symbol");
        field->onReturnKey = [this] { sheet->saveLead (true); };
        field->onEscapeKey = [this] { sheet->loaded = -2; sheet->loadLead(); grabKeyboardFocus(); };
    }
    sheet->lead.setTooltip ("Select a note and attach a lyric or chord. Enter advances to the next onset.");
    sheet->tab.setTooltip ("Show standard six-string guitar tablature for this clip. ! marks unplayable notes.");
    sheet->lead.onClick = [this]
    {
        sheet->editing = ! sheet->editing;
        if (sheet->editing) setWriting (false);
        sheet->lead.setToggleState (sheet->editing,juce::dontSendNotification);
        resized(); repaint();
    };
    sheet->tab.onClick = [this]
    {
        if (sheet->full || isDrums() || session.isRecording()) return;
        score.getDynamicObject()->setProperty ("guitarTab",! sheet->hasTab);
        commit();
    };
    sheet->apply.onClick = [this] { sheet->saveLead (false); };
    sheet->advance.onClick = [this] { sheet->saveLead (true); };
    addAndMakeVisible (sheet->performance);
    addAndMakeVisible (sheet->strength);
    sheet->performance.setTitle ("Performance style");
    sheet->strength.setTitle ("Performance strength");
    sheet->performance.setTooltip ("Playback style for this clip. Auto follows the instrument. As written bypasses performance changes.");
    sheet->strength.setTooltip ("How much to shape timing, dynamics and releases. Written notes stay unchanged.");
    for (int i = 0; i < (int)std::size (performance38::styles); ++i)
        sheet->performance.addItem (performance38::styles[i].name,i+1);
    for (int pct : { 20,40,65,80,100 }) sheet->strength.addItem (String(pct)+"%",pct);
    sheet->performance.onChange = sheet->strength.onChange = [this] { sheet->updatePerformance(); };
    addAndMakeVisible (sheet->transport);
    addAndMakeVisible (sheet->toggle);
    sheet->toggle.setWantsKeyboardFocus (false);
    sheet->toggle.setTooltip ("Switch between all MIDI parts and the editable clip (F)");
    sheet->toggle.onClick = [this]
    {
        if (sheet->full == false)
        {
            sheet->savedCursor = cursor;
            sheet->savedScroll = view.getViewPositionY();
        }
        sheet->full = ! sheet->full;
        sheet->toggle.setButtonText (sheet->full ? "Back to Clip" : "Full Score");
        sheet->transport.origin = -1;
        chosen.clear(); writing = false; sheet->ghost = false; playhead = -1;
        known.clear();
        resized();
        if (! sheet->full) cursor = sheet->savedCursor;
        follow();
        view.setViewPosition (0, sheet->full ? 0 : sheet->savedScroll);
        repaint();
    };

    static const std::tuple<const char*, const char*, const char*, int, char> lengths[] {
        { "Whole note (1)", "headWhole", "", 96, '1' }, { "Half note (2)", "headHalf", "", 48, '2' }, { "Quarter note (4)", "headBlack", "", 24, '4' },
        { "Eighth note (8)", "headBlack", "flag8Up", 12, '8' }, { "Sixteenth note (6)", "headBlack", "flag16Up", 6, '6' }, { "Thirty-second note (3)", "headBlack", "flag32Up", 3, '3' } };
    for (auto& [name, head, flag, base, k] : lengths)
    {
        auto* b = values.add (new Symbol (name, String (flag).isEmpty() ? std::vector<String> { head } : std::vector<String> { head, flag }, 1.4f));
        b->stem = base < 96;
        if (base == 96) b->raise = 0;
        b->onClick = [this, ticks = base] { changeValue ({ ticks, value.dots, value.triplet && ticks < 96 }); };
    }
    auto* dot = values.add (new Symbol ("Dotted: half as long again (.)", { "headBlack", "augDot" }));
    dot->onClick = [this] { changeValue ({ value.base, value.dots > 0 ? 0 : 1, false }); };
    auto* three = values.add (new Symbol ("Triplet: three in the time of two (T)", { "triplet3" }, 0.7f));
    three->onClick = [this] { changeValue ({ juce::jmin (48, value.base), 0, ! value.triplet }); };

    for (auto& [name, what, by] : { std::tuple { "Flat: a half step lower", "flat", -1 }, std::tuple { "Natural", "natural", 2 }, std::tuple { "Sharp: a half step higher", "sharp", 1 } })
        signs.add (new Symbol (name, { what }, 0.3f))->onClick = [this, b = by] { alter (b); };

    static const char* pictures[] { "staccatoAbove", "staccatissimoAbove", "tenutoAbove", "accentAbove", "marcatoAbove" };
    for (size_t i = 0; i < notation::marks().size(); ++i)
        marks.add (new Symbol (notation::marks()[i].words, { pictures[i] }, 0.5f))->onClick = [this, i] { toggleMark (notation::marks()[i].id); };

    selectButton.setTooltip ("Select: click notes, drag them up and down, or drag across several. Cmd+C/X copies/cuts notes, Cmd+V pastes at the cursor, Cmd+D repeats after selection.");
    writeButton.setTooltip ("Write: click the staff, or type the letters A to G. 0 leaves a rest. Shift adds to the chord. (N)");
    slurButton.setTooltip ("Slur: one smooth line over the chosen notes. Again takes it off.");
    louder.setTooltip ("Crescendo: get louder through the chosen notes. Again takes it off.");
    softer.setTooltip ("Diminuendo: get softer through the chosen notes. Again takes it off.");
    barButton.setTooltip ("Make the clip one bar longer");
    namesButton.setTooltip ("Show the name of each bar's chord, and its number in the key");
    selectButton.onClick = [this] { setWriting (false); };
    writeButton.onClick = [this] { setWriting (true); };
    slurButton.onClick = [this] { addSlur(); };
    louder.onClick = [this] { addHairpin (true); };
    softer.onClick = [this] { addHairpin (false); };
    barButton.onClick = [this] { scoreRhythm::Map m (session); clipLength = m.start (m.barAt (clipStart+clipLength)+1) - clipStart; commit(); };
    namesButton.onClick = [this] { showNames = ! showNames; work(); };
    zoomIn.setTitle ("Bigger"); zoomOut.setTitle ("Smaller");
    zoomIn.onClick = [this] { space = juce::jmin (16.0f, space + 1); work(); };
    zoomOut.onClick = [this] { space = juce::jmax (6.0f, space - 1); work(); };

    dynamicBox.addItem ("None", 1);
    for (size_t i = 0; i < dynamics().size(); ++i) dynamicBox.addItem (dynamics()[i].id, (int) i + 2);
    dynamicBox.setTitle ("Dynamic");
    dynamicBox.setTextWhenNothingSelected ("Dynamic");
    dynamicBox.setTooltip ("How loud, from the first chosen note on: ppp is very soft, fff very loud. It changes how the notes play.");
    dynamicBox.onChange = [this] { if (const int i = dynamicBox.getSelectedId(); i > 0) setDynamic (i == 1 ? String() : String (dynamics()[(size_t) i - 2].id)); };
    staffBox.addItemList ({ "Clef: auto", "Treble", "Bass", "Piano" }, 1);
    staffBox.setTitle ("Clef");
    staffBox.setTooltip ("Which staff to write on. Auto looks at how high and low the notes go.");
    staffBox.onChange = [this]
    {
        static const char* names[] { "", "treble", "bass", "grand" };
        if (! score.isObject()) score = var (new juce::DynamicObject());
        score.getDynamicObject()->setProperty ("clef", names[juce::jlimit (0, 3, staffBox.getSelectedItemIndex())]);
        commit();
    };
    SongSettings::fillKeys (root, scale);
    for (int i = 0; i < (int) std::size (SongSettings::sigs); ++i) sig.addItem (String (SongSettings::sigs[i][0]) + "/" + String (SongSettings::sigs[i][1]), i + 1);
    sig.setTitle ("Time signature");
    sig.setTooltip ("Time signature, for the whole song");
    sig.onChange = [this] { if (const int i = sig.getSelectedItemIndex(); i >= 0) session.setSig (SongSettings::sigs[i][0], SongSettings::sigs[i][1]); };
    const auto keyChosen = [this] { session.setKey (juce::jmax (0, root.getSelectedItemIndex()), Key::scales()[juce::jmax (0, scale.getSelectedItemIndex())], snap.getToggleState()); };
    root.onChange = scale.onChange = snap.onClick = keyChosen;
    snap.setTooltip ("New notes land on the nearest note of the key. Hold Option while clicking for any note.");

    for (auto* list : { &values, &signs, &marks }) for (auto* b : *list) addAndMakeVisible (b);
    for (juce::Component* c : { (juce::Component*) &selectButton, (juce::Component*) &writeButton, (juce::Component*) &slurButton, (juce::Component*) &louder, (juce::Component*) &softer, (juce::Component*) &barButton,
                                (juce::Component*) &namesButton, (juce::Component*) &zoomOut, (juce::Component*) &zoomIn, (juce::Component*) &dynamicBox, (juce::Component*) &staffBox, (juce::Component*) &root,
                                (juce::Component*) &scale, (juce::Component*) &sig, (juce::Component*) &snap })
    {
        addAndMakeVisible (c);
        c->setWantsKeyboardFocus (false);
    }
    startTimerHz (30);
}

ScoreView::~ScoreView()    { hush(); }

bool ScoreView::isDrums() const
{
    if (track < 0 || track >= session.tracks.size()) return false;
    const auto& t = *session.tracks[track];
    return t.json["instrument"] == "drums" || t.ableton.contains ("Drum");
}

bool ScoreView::open (int trackIndex, const String& clipId)
{
    if (sheet->full) sheet->toggle.onClick();
    chosen.clear(); sheet->selectVoice (0);
    sheet->transport.origin = -1;
    sheet->loaded = -2;
    sheet->editing = false;
    sheet->lead.setToggleState (false,juce::dontSendNotification);
    track = trackIndex;
    id = clipId;
    known = {};
    chosen.clear();
    cursor = 0;
    view.setViewPosition (0, 0);
    resized();
    return follow();
}

bool ScoreView::follow()
{
    auto c = session.clip (track, id);
    for (int i = 0; i < session.tracks.size() && ! c.isObject(); ++i)
        if (c = session.clip (i, id); c.isObject()) track = i;
    if (! c["notes"].isArray()) return false;

    // Everything this page is drawn from; when none of it changed there is nothing to do.
    auto now = juce::JSON::toString (c, true) + juce::JSON::toString (session.song.project["key"], true) + juce::JSON::toString (session.song.project["sig"], true) + String (session.song.secondsPerBeat()) + String (track);
    now << juce::JSON::toString (session.song.project["scoreMeters"], true);
    if (sheet->full)
    {
        for (auto* t : session.tracks)
        {
            now << "|" << t->json["name"].toString() << "|" << t->json["instrument"].toString() << "|" << t->ableton;
            if (auto* cs = t->json["clips"].getArray())
                for (auto& item : *cs) if (item["notes"].isArray()) now << juce::JSON::toString (item, true);
        }
        if (now != known)
        {
            known = now;
            key = Key::of (session.song.project);
            sheet->assemble();
            if (auto* w = findParentComponentOfClass<juce::DocumentWindow>()) w->setName ("Full Score");
        }
        return true;
    }
    if (now != known)
    {
        known = now;
        notes.clear();
        for (auto& n : *c["notes"].getArray()) notes.add (n.clone());
        score = c["score"].isObject() ? c["score"].clone() : var (new juce::DynamicObject());
        clipStart = SongFile::number (c, "start", 0);
        clipLength = juce::jmax (0.25, session.clipLength (c));
        key = Key::of (session.song.project);
        chosen.erase (std::remove_if (chosen.begin(), chosen.end(), [this] (int i) { return i >= notes.size(); }), chosen.end());
        cursor = juce::jlimit (0.0, clipLength, cursor);
        sheet->dragging = -1;
        if (auto* w = findParentComponentOfClass<juce::DocumentWindow>()) w->setName ("Sheet music: " + c["name"].toString());
        work();
    }
    refreshTools();
    return true;
}

/** Sixteenths, unless something really is written shorter. */
int ScoreView::finest() const
{
    if (value.base == 3) return 3;
    // A played note can land on a thirty-second by chance: it counts when its length does too, or when several do.
    int starts = 0;
    for (auto& n : notes)
    {
        const auto on = [] (double t) { return std::abs (t - std::round (t)) < 0.02 && juce::roundToInt (t) % 3 == 0; };
        const double at = ((double) n["start"] + offset) * 24, length = notation::lengthOf (n) * 24;
        const bool odd = on (at) && juce::roundToInt (at) % 6 != 0;
        if (on (at) && on (length) && (odd || juce::roundToInt (length) % 6 != 0)) return 3;
        if (odd && ++starts > 2) return 3;
    }
    return 6;
}

void ScoreView::work()
{
    if (sheet->full) { layOut(); return; }
    scoreRhythm::Map map (session);
    firstBar = map.barAt (clipStart);
    offset = juce::jmax (0.0, clipStart - map.start (firstBar));

    in.clear();
    for (auto& n : notes) in.push_back ({ juce::jlimit (0, 127, (int) n["pitch"]), (double) n["start"], notation::lengthOf (n) });
    Options o;
    o.beats = session.beatsInBar();
    o.unit = session.beatUnit();
    o.offset = offset;
    o.length = clipLength;
    o.finest = finest();
    o.key = key;
    const auto clef = score["clef"].toString();
    o.staff = isDrums() ? Staff::drums : clef == "treble" ? Staff::treble : clef == "bass" ? Staff::bass : clef == "grand" ? Staff::grand : Staff::automatic;
    std::vector<int> pins;
    for (auto& n : notes) pins.push_back ((int) n["scoreVoice"]);
    written = scoreRhythm::render (in, o, pins, notes, 0, map, firstBar);
    sheet->assigned = pins;
    for (auto& b : written.bars)
        for (auto& p : b.pieces)
            for (int n : p.notes) sheet->assigned[(size_t) n] = p.voice + 1;
    names = isDrums() ? std::vector<Named>() : notation::chords (in, written);
    found = notation::check (in, written, key, isDrums());
    layOut();
    helper->refresh();
    refreshTools();
}

int ScoreView::stepOf (int n) const    { return (sheet->full ? written.staves[(size_t) written.staffOf[(size_t) n]] == Staff::drums : isDrums()) ? drumStep (in[(size_t) n].pitch) : spell (in[(size_t) n].pitch, key).step; }
float ScoreView::yOf (const System& s, int staff, int step) const    { return s.staffY[(size_t) staff] - (float) (step - bottomStep (staff)) * space / 2; }

const ScoreView::System* ScoreView::systemAt (double tick) const
{
    for (auto& s : systems)
        if (! s.measures.empty())
            if (auto& last = written.bars[(size_t) s.measures.back().bar]; tick < last.start + last.length) return &s;
    return systems.empty() ? nullptr : &systems.back();
}

float ScoreView::xOf (const System& s, double tick) const
{
    for (auto& m : s.measures)
    {
        auto& bar = written.bars[(size_t) m.bar];
        if (tick >= bar.start + bar.length && &m != &s.measures.back()) continue;
        for (size_t c = m.columns.size(); c-- > 0;)
            if (tick >= m.columns[c].tick)
            {
                const float to = c + 1 < m.columns.size() ? m.columns[c + 1].x : m.right;
                const int until = c + 1 < m.columns.size() ? m.columns[c + 1].tick : bar.start + bar.length;
                return m.columns[c].x + (to - m.columns[c].x) * (float) juce::jlimit (0.0, 1.0, (tick - m.columns[c].tick) / juce::jmax (1, until - m.columns[c].tick));
            }
        return m.columns.empty() ? m.x : m.columns.front().x;
    }
    return s.right;
}

/** Places every bar: how wide each moment needs to be, which bars share a line, and how far apart the lines are. */
void ScoreView::layOut()
{
    const float sp = space, wide = (float) juce::jmax (300, view.getMaximumVisibleWidth()), left = sheet->full ? 108.0f + 2 * sp : 3 * sp, right = wide - 2 * sp;
    const int fifths = ! sheet->full && isDrums() ? 0 : key.fifths();
    const float clefWide = 4.2f * sp + (float) std::abs (fifths) * sp + (fifths != 0 ? sp : 0), sigWide = 3.2f * sp;

    struct Wide { std::vector<std::pair<int, float>> columns; float total = 0; };
    std::vector<Wide> bars;
    sheet->planLead();
    sheet->signOffset.assign (in.size(), 0);
    float paperWidth = wide;
    for (auto& b : written.bars)
    {
        std::map<int, float> need;                              // room before each moment, for its sharps and flats
        std::map<int, float> behind;
        // Share the accidental plan between spacing and drawing, including
        // cancellations within a measure and simultaneous notes in two voices.
        std::map<std::pair<int,int>, std::vector<int>> attacks;
        for (auto& p : b.pieces)
            for (int n : p.notes) attacks[{ p.start, p.staff }].push_back (n);
        std::map<std::pair<int,int>, int> state;
        for (auto& [where, chord] : attacks)
        {
            auto [tick, staff] = where;
            std::sort (chord.begin(), chord.end(), [&] (int a, int b) { return stepOf (a) > stepOf (b); });
            bool adjacent = false;
            for (size_t i = 1; i < chord.size(); ++i)
                if (stepOf (chord[i-1]) - stepOf (chord[i]) <= 1) adjacent = true;
            const float headRoom = adjacent ? 1.55f : 0.0f;
            need[tick] = std::max (need[tick], headRoom);
            behind[tick] = std::max (behind[tick], headRoom + 0.4f);
            if (written.staves[(size_t) staff] == Staff::drums) continue;
            std::vector<int> lastStep;
            for (int n : chord)
            {
                if (written.start[(size_t) n] != tick) continue;
                const auto a = spell (in[(size_t) n].pitch, key);
                const auto pos = std::make_pair (staff, a.step);
                const int prev = state.count (pos) ? state[pos] : signatureAlter (a.step, fifths);
                if (prev == a.alter) continue;
                state[pos] = a.alter;
                size_t col = 0;
                while (col < lastStep.size() && lastStep[col] - a.step < 7) ++col;
                if (col == lastStep.size()) lastStep.push_back (a.step);
                else lastStep[col] = a.step;
                const float gap = headRoom + 1.35f + 1.25f * (float) col;
                sheet->signOffset[(size_t) n] = gap;
                need[tick] = std::max (need[tick], gap);
            }
        }
        for (auto& p : b.pieces)
        {
            if (p.whole) { need[p.start]; continue; }
            float after = 0.4f;
            if (sheet->words.count (p.start)) after = std::max (after, 0.9f * sheet->words.at(p.start).length());
            if (showNames && sheet->symbols.count (p.start)) after = std::max (after, 1.1f * sheet->symbols.at(p.start).length());
            if (sheet->hasTab) after = std::max (after,1.0f);
            if (p.value.dots > 0) after += 0.7f;
            if (p.value.flags() > 0 && p.beam < 0 && ! p.rest()) after += 0.9f;
            need.try_emplace (p.start, 0.0f);
            behind[p.start] = juce::jmax (behind[p.start], after);
        }
        Wide w;
        for (auto it = need.begin(); it != need.end(); ++it)
        {
            const auto next = std::next (it);
            const int lasts = (next == need.end() ? b.start + b.length : next->first) - it->first;
            const float room = 1.55f + behind[it->first] + 1.05f * std::log2 (juce::jmax (1.0f, (float) lasts / 3)) + (next == need.end() ? 1.15f : next->second);
            w.columns.push_back ({ it->first, room * sp });
            w.total += room * sp;
        }
        if (! w.columns.empty()) w.total += (1.2f + need.begin()->second) * sp;
        w.total = juce::jmax (w.total, 7 * sp);
        bars.push_back (std::move (w));
    }

    const scoreRhythm::Map meters (session);
    auto newMeter = [&] (size_t b) { return b == 0 || meters.at (firstBar + (int) b) != meters.at (firstBar + (int) b - 1); };
    systems.clear();
    float y = 1.5f * sp;
    for (size_t b = 0; b < bars.size();)
    {
        System s;
        s.left = left; s.right = right;
        const float start = left + clefWide + (newMeter (b) ? sigWide : 0);
        size_t to = b;
        float used = 0;
        while (to < bars.size() && (to == b || (! newMeter (to) && used + bars[to].total <= right - start))) used += bars[to++].total;
        const bool last = to == bars.size() || newMeter (to);
        const float stretch = juce::jlimit (1.0f, last ? 1.6f : 4.0f, (right - start) / juce::jmax (1.0f, used));

        // How far the notes reach above and below each staff in this line.
        std::vector<float> above (written.staves.size(), 3), below (written.staves.size(), 3);
        for (size_t i = b; i < to; ++i)
            for (auto& p : written.bars[i].pieces)
                for (const int n : p.notes)
                {
                    const int step = stepOf (n) - bottomStep (p.staff);
                    above[(size_t) p.staff] = juce::jmax (above[(size_t) p.staff], (float) (step - 8) / 2 + 4.2f);
                    below[(size_t) p.staff] = juce::jmax (below[(size_t) p.staff], (float) -step / 2 + 4.2f);
                }
        s.top = y;
        y += (showNames && (! names.empty() || sheet->hasSymbols) ? 5.2f : 2.2f) * sp;
        for (size_t i = 0; i < written.staves.size(); ++i)
        {
            y += above[i] * sp + 4 * sp;
            s.staffY.push_back (y);
            y += (below[i] + (i == 0 ? 2.8f : 0.6f)) * sp;             // dynamics go under the top staff
        }
        if (sheet->hasLyrics) y += 2.8f * sp;
        if (sheet->hasTab) y += 11.0f * sp;
        s.height = y - s.top;
        y += 1.2f * sp;

        float x = start;
        for (; b < to; ++b)
        {
            Measure m { (int) b, x, 0, {} };
            float at = x + (bars[b].total - std::accumulate (bars[b].columns.begin(), bars[b].columns.end(), 0.0f, [] (float sum, auto& c) { return sum + c.second; })) * juce::jmin (1.0f, stretch);
            const float room = x + bars[b].total * stretch - at;
            float all = 0;
            for (auto& c : bars[b].columns) all += c.second;
            for (auto& [tick, w] : bars[b].columns) { m.columns.push_back ({ tick, at }); at += w / juce::jmax (1.0f, all) * room; }
            x += bars[b].total * stretch;
            m.right = x;
            s.measures.push_back (m);
        }
        s.right = x;
        paperWidth = std::max (paperWidth, x + 2 * sp);
        systems.push_back (std::move (s));
    }
    sheet->setSize ((int) std::ceil (paperWidth), juce::jmax (view.getMaximumVisibleHeight(), (int) std::ceil (y + sp)));

    heads.clear();
    for (auto& s : systems)
        for (auto& m : s.measures)
        {
            auto& pieces = written.bars[(size_t) m.bar].pieces;
            for (size_t i = 0; i < pieces.size(); ++i)
                for (const int n : pieces[i].notes)
                {
                    const int step = stepOf (n);
                    const float w = glyph (headOf (pieces[i].value, false)).width * sp;
                    heads.push_back ({ n, pieces[i].staff, step, (int) i, juce::Rectangle<float> (w, sp).withPosition (xOf (s, pieces[i].start), yOf (s, pieces[i].staff, step) - sp / 2) });
                }
        }
    sheet->repaint();
}

//==============================================================================
void ScoreView::Sheet::paint (juce::Graphics& g)
{
    // Paper and ink in every theme, like the notation on the website.
    const juce::Colour paper (0xfffbfaf5), ink (0xff161616), faint (0xff6b6b6b), picked (0xff1264c8), warn (0xffb45300);
    g.fillAll (paper);
    auto& v = owner;
    const float sp = v.space;
    const bool drums = ! full && v.isDrums();
    const int fifths = drums ? 0 : v.key.fifths();
    const auto clip = g.getClipBounds().toFloat();
    const auto isChosen = [&] (int n) { return std::find (v.chosen.begin(), v.chosen.end(), n) != v.chosen.end(); };
    const auto line = [&] (float x0, float y0, float x1, float y1, float w) { g.drawLine (x0, y0, x1, y1, w * sp); };
    const auto arc = [&] (juce::Point<float> a, juce::Point<float> b, float up)
    {
        const float rise = up * juce::jlimit (0.7f, 2.4f, std::abs (b.x - a.x) / sp * 0.16f) * sp, in = (b.x - a.x) * 0.2f;
        juce::Path p;
        p.startNewSubPath (a);
        p.cubicTo (a.x + in, a.y - rise, b.x - in, b.y - rise, b.x, b.y);
        p.cubicTo (b.x - in, b.y - rise - up * 0.22f * sp, a.x + in, a.y - rise - up * 0.22f * sp, a.x, a.y);
        p.closeSubPath();
        g.fillPath (p);
        g.strokePath (p, juce::PathStrokeType (0.08f * sp));
    };

    std::map<int, std::pair<juce::Point<float>, const System*>> tops;          // where a slur can hold on to a note
    const scoreRhythm::Map meters (v.session);
    const auto groups = full ? groupSizes : std::vector<int> { (int) v.written.staves.size() };
    for (auto& s : v.systems)
    {
        if (s.top > clip.getBottom() + 60 || s.top + s.height < clip.getY() - 60) continue;
        g.setColour (ink);

        // Staff lines, clef, key and time
        for (size_t i = 0; i < s.staffY.size(); ++i)
        {
            const float y = s.staffY[i];
            for (int l = 0; l < 5; ++l) line (s.left, y - (float) l * sp, s.right, y - (float) l * sp, 0.12f);
            const auto staff = v.written.staves[i];
            if (full)
            {
                g.setFont (juce::FontOptions (13.0f, juce::Font::bold));
                g.drawFittedText (labels[(int) i], 5, (int) (y - 2 * sp) - 17, 96, 34, juce::Justification::centredRight, 2);
            }
            const float x = s.left + 0.7f * sp;
            if (staff == Staff::drums) stamp (g, "percClef", x + 0.4f * sp, y - 2 * sp, sp);
            else if (staff == Staff::bass) stamp (g, "fClef", x, y - 3 * sp, sp);
            else stamp (g, "gClef", x, y - sp, sp);
            static constexpr int sharps[] { 8, 5, 9, 6, 3, 7, 4 }, flats[] { 4, 7, 3, 6, 2, 5, 1 };      // steps above the bottom line, treble
            for (int k = 0; staff != Staff::drums && k < std::abs (fifths); ++k)
                stamp (g, fifths > 0 ? "sharp" : "flat", s.left + (4.2f + (float) k) * sp, y - (float) ((fifths > 0 ? sharps : flats)[k] - (staff == Staff::bass ? 2 : 0)) * sp / 2, sp);
            const int measure = v.firstBar + s.measures.front().bar;
            auto meterHere = meters.at (measure);
            if (&s == &v.systems.front() || meterHere != meters.at (measure-1))
            {
                const float tx = s.left + 4.4f * sp + (float) std::abs (fifths) * sp + (fifths != 0 ? sp : 0);
                const auto number = [&] (int n, float ty)
                {
                    const String digits (n);
                    float all = 0, at = tx;
                    for (auto c : digits) all += glyph ("time" + String::charToString (c)).width * sp;
                    at += (1.9f * sp - all) / 2;
                    for (auto c : digits) { stamp (g, "time" + String::charToString (c), at, ty, sp); at += glyph ("time" + String::charToString (c)).width * sp; }
                };
                number (meterHere.beats, y - 3 * sp);
                number (meterHere.unit, y - sp);
            }
        }
        const float high = s.staffY.front() - 4 * sp, low = s.staffY.back();
        if (s.staffY.size() > 1)
        {
            line (s.left, high, s.left, low, 0.16f);
        }
        // Each part owns its barlines. Only a grand staff gets a brace.
        size_t first = 0;
        for (int count : groups)
        {
            const float a = s.staffY[first] - 4 * sp, b = s.staffY[first + (size_t) count - 1];
            if (count == 2)
            {
                juce::Path brace;
                const float mid = (a + b) / 2, x = s.left - 0.4f * sp;
                brace.startNewSubPath (x, a);
                brace.cubicTo (x - 1.9f * sp, a + 2 * sp, x + 0.5f * sp, mid - 2 * sp, x - 1.2f * sp, mid);
                brace.cubicTo (x + 0.5f * sp, mid + 2 * sp, x - 1.9f * sp, b - 2 * sp, x, b);
                g.strokePath (brace, juce::PathStrokeType (0.34f * sp, juce::PathStrokeType::curved));
            }
            for (auto& m : s.measures)
            {
                if (m.bar == (int) v.written.bars.size() - 1)
                {
                    line (m.right - 0.9f * sp, a, m.right - 0.9f * sp, b, 0.14f);
                    g.fillRect (m.right - 0.5f * sp, a, 0.5f * sp, b - a);
                }
                else line (m.right, a, m.right, b, 0.14f);
            }
            first += (size_t) count;
        }
        for (auto& m : s.measures)
        {
            auto& bar = v.written.bars[(size_t) m.bar];
            g.setFont (juce::FontOptions (juce::jmax (10.0f, 1.2f * sp)));
            g.setColour (faint);
            const float numberX = &m == &s.measures.front() ? s.left : m.x;
            g.drawText (String (v.firstBar + m.bar + 1), juce::Rectangle<float> (numberX, s.top, 6 * sp, 1.5f * sp), juce::Justification::centredLeft);
            g.setColour (ink);

            // Which staves hold two parts here, so their stems go apart.
            std::vector<bool> two (s.staffY.size(), false);
            for (auto& p : bar.pieces) for (auto& q : bar.pieces) if (p.voice == 1 && q.voice == 0 && p.staff == q.staff) two[(size_t) p.staff] = true;

            // Stem directions first: a beamed group shares one.
            const auto stemUp = [&] (const Piece& p)
            {
                if (two[(size_t) p.staff] || std::any_of (p.notes.begin(), p.notes.end(), [&] (int n) { return (int) v.notes[n]["scoreVoice"] != 0; })) return p.voice == 0;
                if (v.written.staves[(size_t) p.staff] == Staff::drums) return true;
                int lowest = 999, highest = -999;
                for (auto& q : bar.pieces)
                    if (&q == &p || (p.beam >= 0 && q.beam == p.beam))
                        for (const int n : q.notes) { lowest = juce::jmin (lowest, v.stepOf (n)); highest = juce::jmax (highest, v.stepOf (n)); }
                const int middle = v.bottomStep (p.staff) + 4;
                return highest - middle < middle - lowest;
            };

            struct Stem { const Piece* piece; float x, from, tip; bool up; };
            std::map<int, std::vector<Stem>> beams;
            std::map<std::pair<int, int>, std::vector<Stem>> threes;

            std::vector<const Piece*> inOrder;
            for (auto& p : bar.pieces) inOrder.push_back (&p);
            std::stable_sort (inOrder.begin(), inOrder.end(), [] (auto* a, auto* b) { return a->start < b->start; });
            for (auto* piece : inOrder)
            {
                auto& p = *piece;
                const bool percussion = v.written.staves[(size_t) p.staff] == Staff::drums;
                const float x = v.xOf (s, p.start), base = s.staffY[(size_t) p.staff];
                if (p.rest())
                {
                    if (p.voice == 1 && p.whole) continue;
                    float shift = two[(size_t) p.staff] ? (p.voice == 0 ? -2.0f : 2.0f) * sp : 0;
                    if (two[(size_t) p.staff])
                    {
                        // Where the upper part rests too, one rest does for both, and the lower part needs none before it comes in.
                        // Any other rest keeps clear of the other part's notes.
                        const auto sounds = [&] (int voice, int from, int to) { return std::any_of (bar.pieces.begin(), bar.pieces.end(), [&] (auto& q) { return q.staff == p.staff && q.voice == voice && ! q.rest() && q.start < to && q.end() > from; }); };
                        const bool alone = ! sounds (1 - p.voice, p.start, p.end());
                        if (p.voice == 1 && p.tuplet < 0 && (alone || ! sounds (1, bar.start, p.start))) continue;
                        const auto other = std::find_if (bar.pieces.begin(), bar.pieces.end(), [&] (auto& q) { return q.staff == p.staff && q.voice != p.voice && q.start == p.start; });
                        if (alone && p.voice == 0) shift = 0;
                        else if (other != bar.pieces.end())
                            for (const int n : other->notes)
                            {
                                const float y = v.yOf (s, p.staff, v.stepOf (n)), middle = base - 2 * sp;
                                while (p.voice == 0 ? middle + shift + 2 * sp > y : middle + shift - 2 * sp < y) shift += p.voice == 0 ? -sp : sp;
                            }
                    }
                    const String name = p.value.base >= 96 ? "restWhole" : p.value.base >= 48 ? "restHalf" : p.value.base >= 24 ? "rest4" : p.value.base >= 12 ? "rest8" : p.value.base >= 6 ? "rest16" : "rest32";
                    const float rx = p.whole ? (m.x + m.right) / 2 - glyph (name).width * sp / 2 : x;
                    g.setColour (ink);
                    stamp (g, name, rx, base - (p.value.base >= 96 ? 3 : 2) * sp + shift, sp);
                    if (p.value.dots > 0) stamp (g, "augDot", rx + glyph (name).width * sp + 0.3f * sp, base - 2.5f * sp + shift, sp);
                    if (p.tuplet >= 0) threes[{ p.staff * 2 + p.voice, p.tuplet }].push_back ({ piece, x, base - 2 * sp, base - 4 * sp, true });
                    continue;
                }

                const bool up = stemUp (p);
                auto order = p.notes;
                std::sort (order.begin(), order.end(), [&] (int a, int b) { return v.stepOf (a) < v.stepOf (b); });
                const float w = glyph (headOf (p.value, false)).width * sp;
                const int bottom = v.stepOf (order.front()), top = v.stepOf (order.back());
                const float push = two[(size_t) p.staff] && p.voice == 1 && std::any_of (bar.pieces.begin(), bar.pieces.end(), [&] (auto& q)      // two parts a step apart stand side by side
                    { return q.staff == p.staff && q.voice == 0 && q.start == p.start && ! q.rest() && std::any_of (q.notes.begin(), q.notes.end(), [&] (int n) { return std::abs (v.stepOf (n) - top) == 1; }); }) ? w : 0;

                // Ledger lines
                g.setColour (ink);
                for (int l = v.bottomStep (p.staff) - 2; l >= bottom; l -= 2) line (x + push - 0.35f * sp, v.yOf (s, p.staff, l), x + push + w + 0.35f * sp, v.yOf (s, p.staff, l), 0.16f);
                for (int l = v.bottomStep (p.staff) + 10; l <= top; l += 2) line (x + push - 0.35f * sp, v.yOf (s, p.staff, l), x + push + w + 0.35f * sp, v.yOf (s, p.staff, l), 0.16f);

                int before = -99;
                bool shifted = false;
                std::vector<int> place;                             // steps in stem order, so seconds sit either side of the stem
                if (! up) std::reverse (order.begin(), order.end());
                for (const int n : order)
                {
                    const int step = v.stepOf (n);
                    shifted = std::abs (step - before) == 1 && ! shifted;
                    before = step;
                    const float hx = x + push + (shifted ? (up ? w : -w) : 0), y = v.yOf (s, p.staff, step);
                    const bool concerned = std::any_of (v.found.begin(), v.found.end(), [&] (auto& f) { return f.note == n; });
                    g.setColour (isChosen (n) ? picked : ink);
                    stamp (g, headOf (p.value, percussion && drumCross (v.in[(size_t) n].pitch)), hx, y, sp);
                    if (p.value.dots > 0) stamp (g, "augDot", x + push + w + 0.35f * sp, ((step - v.bottomStep (p.staff)) % 2 == 0) ? y - sp / 2 : y, sp);

                    const bool begins = p.start == v.written.start[(size_t) n];
                    if (begins && signOffset[(size_t) n] > 0)
                    {
                        const auto spelled = spell (v.in[(size_t) n].pitch, v.key);
                        static const char* names[] { "doubleFlat", "flat", "natural", "sharp", "doubleSharp" };
                        stamp (g, names[juce::jlimit (0, 4, spelled.alter + 2)], x - signOffset[(size_t) n] * sp, y, sp);
                    }
                    if (concerned && begins)
                    {
                        g.setColour (warn);
                        juce::Path wave;
                        const float wy = y + 1.0f * sp;
                        wave.startNewSubPath (hx - 0.2f * sp, wy);
                        for (int k = 1; k <= 6; ++k) wave.lineTo (hx - 0.2f * sp + (float) k * 0.28f * sp, wy + (k % 2 ? 0.22f : 0.0f) * sp);
                        g.strokePath (wave, juce::PathStrokeType (juce::jmax (1.2f, 0.14f * sp)));
                    }
                    // Ties go to the next piece of the same note.
                    if (p.tied)
                    {
                        g.setColour (ink);
                        const double next = p.end();
                        const float dy = (up ? 0.65f : -0.65f) * sp, to = next >= bar.start + bar.length && &m == &s.measures.back() ? m.right : v.xOf (s, next) - 0.1f * sp;
                        arc ({ hx + w + 0.05f * sp, y + dy }, { juce::jmax (hx + w + 0.8f * sp, to), y + dy }, up ? -1.0f : 1.0f);
                    }
                    if (! begins && p.start == bar.start && &m == &s.measures.front() && m.bar > 0)       // the tie carried over from the line above
                    {
                        g.setColour (ink);
                        const float dy = (up ? 0.65f : -0.65f) * sp;
                        arc ({ x - 1.4f * sp, y + dy }, { x - 0.1f * sp, y + dy }, up ? -1.0f : 1.0f);
                    }
                }
                const float yLow = v.yOf (s, p.staff, bottom), yHigh = v.yOf (s, p.staff, top);
                g.setColour (ink);

                float tip = up ? yHigh - 3.5f * sp : yLow + 3.5f * sp;
                if (p.value.flags() == 3) tip += (up ? -0.8f : 0.8f) * sp;
                const float centre = base - 2 * sp;
                if (up ? tip > centre : tip < centre) if (! two[(size_t) p.staff]) tip = centre;       // stems far from the staff reach its middle
                const float sx = up ? x + push + w - 0.06f * sp : x + push + 0.06f * sp;
                const Stem stem { piece, sx, up ? yLow : yHigh, tip, up };
                if (p.value.base < 96)
                {
                    if (p.beam >= 0) beams[p.beam].push_back (stem);
                    else
                    {
                        line (sx, stem.from, sx, tip, 0.12f);
                        if (p.value.flags() > 0) stamp (g, "flag" + String (p.value.flags() == 1 ? "8" : p.value.flags() == 2 ? "16" : "32") + (up ? "Up" : "Down"), sx - 0.06f * sp, tip, sp);
                    }
                }
                if (p.tuplet >= 0) threes[{ p.staff * 2 + p.voice, p.tuplet }].push_back (stem);

                // Marks: on the head's side, away from the stem, the short ones nearest.
                const bool opens = p.start == v.written.start[(size_t) order.front()];
                const bool over = two[(size_t) p.staff] ? p.voice == 0 : ! up;
                float y = over ? (up ? tip : yHigh) - 1.1f * sp : (up ? yLow : tip) + 1.1f * sp;
                if (opens)
                {
                    const auto put = [&] (const char* id, const char* name, float room)
                    {
                        if (! std::any_of (order.begin(), order.end(), [&] (int n) { return isMarked (v.notes[n], id); })) return;
                        const auto symbol = String (name) + (over ? "Above" : "Below");
                        // Out of the staff lines for the bigger ones
                        if (room > 0.9f) y = over ? juce::jmin (y, base - 4.9f * sp) : juce::jmax (y, base + 0.9f * sp);
                        stamp (g, symbol, x + push + w / 2 - glyph (symbol).width * sp / 2, y, sp);
                        y += (over ? -room : room) * sp;
                    };
                    put ("staccato", "staccato", 0.8f);
                    put ("staccatissimo", "staccatissimo", 1.2f);
                    put ("tenuto", "tenuto", 0.8f);
                    put ("accent", "accent", 1.2f);
                    put ("marcato", "marcato", 1.3f);
                    for (const int n : order) tops[n] = { { x + push + w / 2, juce::jmin (yHigh - 1.0f * sp, up ? tip - 0.4f * sp : over ? y : yHigh - 1.0f * sp) }, &s };
                }
            }

            // Beams: one straight line per group, never steeper than a space, long enough for every stem.
            for (auto& [_, list] : beams)
            {
                const bool up = list.front().up;
                const float x0 = list.front().x, x1 = list.back().x;
                const float slope = x1 > x0 ? juce::jlimit (-1.0f * sp, 1.0f * sp, list.back().tip - list.front().tip) / (x1 - x0) : 0;
                float at = up ? 1.0e9f : -1.0e9f;
                for (auto& t : list) { const float y = t.tip - slope * (t.x - x0); at = up ? juce::jmin (at, y) : juce::jmax (at, y); }
                const auto yAt = [&] (float x) { return at + slope * (x - x0); };
                const auto beam = [&] (float a, float b, int level)
                {
                    const float down = (up ? 1.0f : -1.0f) * (float) level * 0.75f * sp, thick = (up ? 0.5f : -0.5f) * sp;
                    juce::Path p;
                    p.startNewSubPath (a - 0.06f * sp, yAt (a) + down);
                    p.lineTo (b + 0.06f * sp, yAt (b) + down);
                    p.lineTo (b + 0.06f * sp, yAt (b) + down + thick);
                    p.lineTo (a - 0.06f * sp, yAt (a) + down + thick);
                    p.closeSubPath();
                    g.fillPath (p);
                };
                g.setColour (ink);
                for (auto& t : list) line (t.x, t.from, t.x, yAt (t.x), 0.12f);
                beam (x0, x1, 0);
                for (int level = 1; level < 3; ++level)
                    for (size_t i = 0; i < list.size(); ++i)
                    {
                        if (list[i].piece->value.flags() <= level) continue;
                        const bool next = i + 1 < list.size() && list[i + 1].piece->value.flags() > level, was = i > 0 && list[i - 1].piece->value.flags() > level;
                        if (next) beam (list[i].x, list[i + 1].x, level);
                        else if (! was) { if (i > 0) beam (list[i].x - 1.1f * sp, list[i].x, level); else beam (list[i].x, list[i].x + 1.1f * sp, level); }
                    }
                for (auto& [k, three] : threes) for (auto& t : three) if (t.piece->beam == list.front().piece->beam && t.piece->beam >= 0) t.tip = yAt (t.x);
            }

            // Triplets: a 3, and a bracket where no beam holds them together.
            for (auto& [where, list] : threes)
            {
                const bool beamed = std::all_of (list.begin(), list.end(), [&] (auto& t) { return t.piece->beam >= 0 && t.piece->beam == list.front().piece->beam; });
                const bool up = where.first % 2 == 1 ? false : beamed ? list.front().up : true;
                float y = up ? 1.0e9f : -1.0e9f;
                for (auto& t : list) y = up ? juce::jmin (y, t.tip, t.from) : juce::jmax (y, t.tip, t.from);
                const float x0 = list.front().x, x1 = list.back().x + (beamed ? 0 : 1.2f * sp), mid = (x0 + x1) / 2, ny = up ? y - 0.5f * sp : y + 1.8f * sp;
                g.setColour (ink);
                const int divisor = where.second / 100000;
                if (divisor == 5 || divisor == 7)
                {
                    g.setFont (juce::FontOptions (1.8f * sp, juce::Font::bold | juce::Font::italic));
                    g.drawText (String (divisor), juce::Rectangle<float> (mid-sp,ny-1.6f*sp,2*sp,1.9f*sp), juce::Justification::centred);
                }
                else stamp (g, "triplet3", mid - glyph ("triplet3").width * sp / 2, ny, sp);
                if (! beamed && list.size() > 1)
                {
                    const float by = ny - 0.6f * sp, hook = up ? 0.7f * sp : -0.7f * sp;
                    line (x0, by, mid - sp, by, 0.1f); line (mid + sp, by, x1, by, 0.1f);
                    line (x0, by, x0, by + hook, 0.1f); line (x1, by, x1, by + hook, 0.1f);
                }
            }
        }

        // Chord names over the line, their numbers in the key under them
        if (v.showNames && ! hasSymbols)
            for (auto& n : v.names)
                if (v.systemAt (n.beat * 24) == &s)
                {
                    const float x = v.xOf (s, n.beat * 24);
                    const auto* next = &n + 1;
                    const float limit = next != v.names.data() + v.names.size() && v.systemAt (next->beat * 24) == &s ? v.xOf (s, next->beat * 24) : s.right;
                    const float width = std::max (1.0f, limit - x - 0.3f * sp);
                    g.setColour (ink);
                    g.setFont (juce::FontOptions (1.6f * sp, juce::Font::bold));
                    g.drawText (notation::name (n.chord, v.key), juce::Rectangle<float> (x, s.top + 1.8f * sp, width, 1.8f * sp), juce::Justification::centredLeft);
                    g.setColour (faint);
                    g.setFont (juce::FontOptions (1.25f * sp));
                    g.drawText (roman (n.chord, v.key), juce::Rectangle<float> (x, s.top + 3.5f * sp, width, 1.5f * sp), juce::Justification::centredLeft);
                }

        // Explicit chord symbols replace inferred names in a lead sheet.
        const float bottomY = s.top + s.height;
        const float lyricY = bottomY - (hasTab ? 11.0f : 0.f)*sp - 2.8f*sp;
        const float tabY = bottomY - 9.0f*sp;
        const auto textRow = [&] (const std::map<int,String>& labels_, bool chord)
        {
            g.setColour (ink);
            g.setFont (juce::FontOptions ((chord ? 1.7f : 1.55f)*sp,chord ? juce::Font::bold : juce::Font::plain));
            for (auto it = labels_.begin(); it != labels_.end(); ++it)
            {
                if (v.systemAt (it->first) != &s) continue;
                auto next = std::next (it);
                float x = v.xOf (s,it->first);
                float until = next != labels_.end() && v.systemAt (next->first) == &s ? v.xOf (s,next->first) : s.right;
                g.drawFittedText (it->second,(int)x,(int)(chord ? s.top+1.8f*sp : lyricY),
                    std::max (1,(int)(until-x-0.25f*sp)),(int)(2.3f*sp),juce::Justification::centredLeft,1,0.55f);
            }
        };
        if (v.showNames && hasSymbols) textRow (symbols,true);
        if (hasLyrics) textRow (words,false);
        if (hasTab)
        {
            const float gap = 1.45f*sp;
            g.setFont (juce::FontOptions (1.25f*sp,juce::Font::bold));
            for (int k = 0; k < 6; ++k)
            {
                const float y = tabY+k*gap;
                g.setColour (faint);
                line (s.left,y,s.right,y,0.085f);
                g.drawText (String::charToString ("eBGDAE"[k]),juce::Rectangle<float> (s.left-2.0f*sp,y-0.7f*sp,1.6f*sp,1.4f*sp),juce::Justification::centred);
            }
            line (s.left,tabY,s.left,tabY+5*gap,0.12f);
            for (auto& m : s.measures) line (m.right,tabY,m.right,tabY+5*gap,0.12f);
            for (auto& [tick, positions] : frets)
                if (v.systemAt (tick) == &s)
                    for (auto f : positions)
                    {
                        const float x = v.xOf (s,tick)+0.6f*sp, y = tabY + (f.string < 0 ? -gap : f.string*gap);
                        const juce::Rectangle<float> box (x-sp,y-0.66f*sp,2*sp,1.32f*sp);
                        g.setColour (paper); g.fillRect (box);
                        g.setColour (f.string < 0 ? theme::red : ink);
                        g.drawText (f.string < 0 ? String ("!") : String (f.fret),box,juce::Justification::centred);
                    }
        }

        // Dynamics and hairpins, between the staves of a piano or under a single one
        float deep = s.staffY.front();
        for (auto& h : v.heads) if (h.staff == 0 && h.box.getY() > s.top && h.box.getY() < s.top + s.height) deep = juce::jmax (deep, h.box.getBottom());
        const float dy = juce::jmax (s.staffY.front() + 3.4f * sp, deep + 2.6f * sp);
        g.setColour (ink);
        if (auto* list = v.score["dynamics"].getArray())
            for (auto& d : *list)
                if (const double tick = ((double) d["at"] + v.offset) * 24; v.systemAt (tick) == &s)
                {
                    float x = v.xOf (s, tick) - 0.3f * sp;
                    for (auto c : d["mark"].toString())
                    {
                        const String name = "dyn" + String::charToString (juce::CharacterFunctions::toUpperCase (c));
                        stamp (g, name, x, dy, sp);
                        x += glyph (name).width * sp * 0.92f;
                    }
                }
        if (auto* list = v.score["hairpins"].getArray())
            for (auto& h : *list)
            {
                const double from = ((double) h["from"] + v.offset) * 24, to = ((double) h["to"] + v.offset) * 24;
                const double first = v.written.bars[(size_t) s.measures.front().bar].start, last = v.written.bars[(size_t) s.measures.back().bar].start + v.written.bars[(size_t) s.measures.back().bar].length;
                if (to <= first || from >= last) continue;
                const float all = 0.75f * sp;
                const double a = juce::jmax (from, first), b = juce::jmin (to, last);
                const auto open = [&] (double t) { const double part = (t - from) / juce::jmax (1.0, to - from); return (float) (h["kind"] == "dim" ? 1 - part : part) * all; };
                // Clear of a dynamic at either end
                const auto marked = [&] (double t) { if (auto* ds = v.score["dynamics"].getArray()) for (auto& d : *ds) if (std::abs (((double) d["at"] + v.offset) * 24 - t) < 1) return true; return false; };
                const float xa = v.xOf (s, a) + (marked (a) ? 2.6f * sp : 0), xb = (b >= last ? s.right - 0.5f * sp : v.xOf (s, b)) - (marked (b) ? 1.4f * sp : 0), y = dy - 0.5f * sp;
                if (xb - xa < sp) continue;
                line (xa, y - open (a), xb, y - open (b), 0.13f);
                line (xa, y + open (a), xb, y + open (b), 0.13f);
            }

        // The song's place, and where writing goes on
        if (v.playhead >= 0 && v.systemAt (v.playhead) == &s)
        {
            g.setColour (theme::red.withAlpha (0.8f));
            g.fillRect (v.xOf (s, v.playhead) + 0.5f * sp, high - 1.5f * sp, 1.6f, (hasTab || hasLyrics ? bottomY : low) - high + 3 * sp);
        }
        if (v.writing && v.systemAt ((v.cursor + v.offset) * 24) == &s && v.cursor < v.clipLength - 1.0e-6)
        {
            g.setColour (picked.withAlpha (0.2f));
            g.fillRect (v.xOf (s, (v.cursor + v.offset) * 24) - 0.4f * sp, high - 1.2f * sp, 2 * sp, low - high + 2.4f * sp);
        }
        if (ghost && v.systemAt (ghostBeat * 24) == &s)
        {
            g.setColour (picked.withAlpha (0.55f));
            const float x = v.xOf (s, ghostBeat * 24), y = v.yOf (s, ghostStaff, ghostStep);
            for (int l = v.bottomStep (ghostStaff) - 2; l >= ghostStep; l -= 2) line (x - 0.35f * sp, v.yOf (s, ghostStaff, l), x + 1.6f * sp, v.yOf (s, ghostStaff, l), 0.14f);
            for (int l = v.bottomStep (ghostStaff) + 10; l <= ghostStep; l += 2) line (x - 0.35f * sp, v.yOf (s, ghostStaff, l), x + 1.6f * sp, v.yOf (s, ghostStaff, l), 0.14f);
            stamp (g, headOf (v.value, drums && drumCross (drumAt (ghostStep))), x, y, sp);
        }
    }

    // Slurs last, over whatever they cover
    g.setColour (ink);
    if (auto* list = v.score["slurs"].getArray())
        for (auto& slur : *list)
        {
            const auto end = [&] (const char* which) -> const std::pair<juce::Point<float>, const System*>*
            {
                const std::pair<juce::Point<float>, const System*>* best = nullptr;
                for (auto& [n, at] : tops) if (std::abs (v.startOf (n) - (double) slur[which]) < 0.05 && (best == nullptr || at.first.y < best->first.y)) best = &at;
                return best;
            };
            const auto *a = end ("from"), *b = end ("to");
            if (a != nullptr && b != nullptr && a->second == b->second)
            {
                float peak = juce::jmin (a->first.y, b->first.y);
                for (auto& [n, at] : tops) if (at.second == a->second && at.first.x > a->first.x && at.first.x < b->first.x && at.first.y < peak) peak = at.first.y;
                const float lift = peak < juce::jmin (a->first.y, b->first.y) ? juce::jmin (a->first.y, b->first.y) - peak : 0;
                arc (a->first.translated (0, -lift * 0.6f), b->first.translated (0, -lift * 0.6f), 1.0f);
            }
            else
            {
                if (a != nullptr) arc (a->first, { a->second->right, a->first.y - sp }, 1.0f);
                if (b != nullptr) arc ({ v.xOf (*b->second, v.written.bars[(size_t) b->second->measures.front().bar].start) - sp, b->first.y - sp }, b->first, 1.0f);
            }
        }

    if (! box.isEmpty())
    {
        g.setColour (picked.withAlpha (0.12f));
        g.fillRect (box);
        g.setColour (picked);
        g.drawRect (box, 1.0f);
    }
}

//==============================================================================
void ScoreView::paint (juce::Graphics& g)
{
    g.fillAll (tint (theme::now().back));
    g.setColour (tint (theme::now().line));
    if (sheet->full)
    {
        g.setColour (tint (theme::now().text));
        g.setFont (juce::FontOptions (15.0f, juce::Font::bold));
        g.drawText ("Full Score    /    Concert pitch    /    MIDI parts    /    Read only", 140, 0, getWidth()-225, 44, juce::Justification::centredLeft);
        return;
    }
    for (const int x : gaps) g.fillRect (x, 10, 1, 24);
}

void ScoreView::resized()
{
    auto r = getLocalBounds();
    sheet->transport.setBounds (r.removeFromBottom (43));
    sheet->transport.sync();
    for (auto* child : getChildren())
        child->setVisible (! sheet->full || child == &sheet->toggle || child == &sheet->transport || child == &view || child == &zoomIn || child == &zoomOut);
    if (sheet->full)
    {
        sheet->toggle.setBounds (10, 7, 116, 30);
        zoomOut.setBounds (getWidth()-72, 7, 28, 30);
        zoomIn.setBounds (getWidth()-40, 7, 28, 30);
        view.setBounds (r.withTrimmedTop (44));
        if (known.isNotEmpty()) layOut();
        return;
    }
    auto one = r.removeFromTop (44).reduced (10, 7), two = r.removeFromTop (38).reduced (10, 0).withTrimmedBottom (8);
    gaps.clear();
    const auto put = [] (juce::Rectangle<int>& row, juce::Component& c, int w) { c.setBounds (row.removeFromLeft (w)); row.removeFromLeft (3); };
    const auto gap = [&] { one.removeFromLeft (4); gaps.push_back (one.getX()); one.removeFromLeft (8); };
    put (one, selectButton, 58); put (one, writeButton, 54); gap();
    for (auto* b : values) put (one, *b, 32); gap();
    for (auto* b : signs) put (one, *b, 28); gap();
    for (auto* b : marks) put (one, *b, 28); gap();
    put (one, slurButton, 46); put (one, dynamicBox, 98);
    if (one.getWidth() > 124) { put (one, louder, 60); put (one, softer, 60); }
    else { louder.setBounds (two.removeFromRight (60)); two.removeFromRight (3); softer.setBounds (two.removeFromRight (60)); two.removeFromRight (10); }

    put (two, root, 62); put (two, scale, 150); put (two, sig, 72);
    put (two, snap, 136); two.removeFromLeft (6);
    put (two, staffBox, 104); put (two, barButton, 58); put (two, namesButton, 66); two.removeFromLeft (6);
    put (two, zoomOut, 26); put (two, zoomIn, 26);

    auto side = r.removeFromRight (juce::jlimit (210, 270, getWidth() / 4));
    sheet->toggle.setBounds (side.removeFromTop (36).reduced (10, 3));
    auto leadRow = side.removeFromTop (34).reduced (10,2);
    sheet->tab.setBounds (leadRow.removeFromRight (60));
    sheet->lead.setBounds (leadRow.withTrimmedRight (4));
    auto expression = side.removeFromTop (35).reduced (10,2);
    sheet->strength.setBounds (expression.removeFromRight (70));
    sheet->performance.setBounds (expression.withTrimmedRight (4));
    auto edit = side.reduced (10,2);
    for (juce::Component* field : std::initializer_list<juce::Component*> { &sheet->lyricTitle,&sheet->symbolTitle,&sheet->lyric,&sheet->symbol,&sheet->apply,&sheet->advance,&sheet->hint })
        field->setVisible (sheet->editing);
    for (auto* label : { &sheet->lyricTitle,&sheet->symbolTitle,&sheet->hint })
        label->setColour (juce::Label::textColourId,tint(theme::now().text));
    sheet->lyricTitle.setBounds (edit.removeFromTop (20));
    sheet->lyric.setBounds (edit.removeFromTop (30));
    edit.removeFromTop (5);
    sheet->symbolTitle.setBounds (edit.removeFromTop (20));
    sheet->symbol.setBounds (edit.removeFromTop (30));
    auto actions = edit.removeFromTop (38).reduced (0,4);
    sheet->apply.setBounds (actions.removeFromLeft (66));
    sheet->advance.setBounds (actions.withTrimmedLeft (4));
    sheet->hint.setBounds (edit.removeFromTop (106));
    for (juce::Component* c : std::initializer_list<juce::Component*> { &sheet->autoVoice,&sheet->upper,&sheet->lower,&sheet->meter,&sheet->five,&sheet->seven,helper.get() })
        c->setVisible (! sheet->editing);
    auto row = side.removeFromTop (34).reduced (9, 2);
    const int third = row.getWidth() / 3;
    sheet->autoVoice.setBounds (row.removeFromLeft (third).reduced (1, 0));
    sheet->upper.setBounds (row.removeFromLeft (third).reduced (1, 0));
    sheet->lower.setBounds (row.reduced (1, 0));
    auto rhythm = side.removeFromTop (34).reduced (9,2);
    sheet->seven.setBounds (rhythm.removeFromRight (46).reduced (1,0));
    sheet->five.setBounds (rhythm.removeFromRight (46).reduced (1,0));
    sheet->meter.setBounds (rhythm.reduced (1,0));
    helper->setBounds (side);
    view.setBounds (r);
    if (! known.isEmpty()) work();
}

void ScoreView::refreshTools()
{
    sheet->transport.sync();
    sheet->loadLead();
    sheet->showPerformance();
    const auto list = targets();
    const bool may = ! session.isRecording();
    selectButton.setToggleState (! writing, juce::dontSendNotification);
    writeButton.setToggleState (writing, juce::dontSendNotification);

    // The tools show what the chosen note is.
    if (! list.empty() && ! writing)
    {
        const int ticks = written.end[(size_t) list.front()] - written.start[(size_t) list.front()];
        for (const int base : { 96, 48, 24, 12, 6, 3 })
            for (const Value v : { Value { base, 0, false }, Value { base, 1, false }, Value { base, 0, true } })
                if (v.ticks() == ticks && ! (v.triplet && base > 48)) value = v;
    }
    static constexpr int bases[] { 96, 48, 24, 12, 6, 3 };
    for (int i = 0; i < 6; ++i) values[i]->setToggleState (value.base == bases[i], juce::dontSendNotification);
    values[6]->setToggleState (value.dots > 0, juce::dontSendNotification);
    values[7]->setToggleState (value.triplet, juce::dontSendNotification);
    static constexpr int by[] { -1, 2, 1 };
    for (int i = 0; i < 3; ++i) { signs[i]->setToggleState (writing && alterNext && sharpen == by[i], juce::dontSendNotification); signs[i]->setEnabled (may && ! isDrums() && (writing || ! list.empty())); }
    for (int i = 0; i < marks.size(); ++i)
    {
        marks[i]->setToggleState (! list.empty() && isMarked (notes[list.front()], notation::marks()[(size_t) i].id), juce::dontSendNotification);
        marks[i]->setEnabled (may && ! list.empty());
    }
    for (auto* b : { &slurButton, &louder, &softer }) b->setEnabled (may && list.size() > 1);
    dynamicBox.setEnabled (may && ! list.empty());
    int here = 0;
    if (auto* written_ = score["dynamics"].getArray(); written_ != nullptr && ! list.empty())
        for (auto& d : *written_) if (std::abs ((double) d["at"] - startOf (list.front())) < 0.02)
            for (size_t i = 0; i < dynamics().size(); ++i) if (d["mark"] == dynamics()[i].id) here = (int) i + 2;
    dynamicBox.setSelectedId (here, juce::dontSendNotification);
    static const char* clefs[] { "", "treble", "bass", "grand" };
    for (int i = 0; i < 4; ++i) if (score["clef"].toString() == clefs[i]) staffBox.setSelectedItemIndex (i, juce::dontSendNotification);
    staffBox.setEnabled (may && ! isDrums());
    SongSettings::showKey (root, scale, key);
    sig.setText (String (session.beatsInBar()) + "/" + String (session.beatUnit()), juce::dontSendNotification);
    snap.setToggleState (key.snap, juce::dontSendNotification);
    snap.setEnabled (key.known());
    namesButton.setToggleState (showNames, juce::dontSendNotification);
    barButton.setEnabled (may);
    scoreRhythm::Map map (session);
    const int b = map.barAt (clipStart + cursor);
    const auto m = map.at (b);
    sheet->meter.setTextWhenNothingSelected ("Bar " + String (b+1) + "  " + String (m.beats) + "/" + String (m.unit));
    sheet->meter.setEnabled (may);
    const bool split = may && list.size() == 1 && std::abs (notation::lengthOf (notes[list.front()]) - 1) < 1.e-6
        && std::abs (cursor + clipStart - map.start (b) - std::round (cursor + clipStart - map.start (b))) < 1.e-5
        && cursor + clipStart + 1 <= map.start (b+1) + 1.e-6;
    sheet->five.setEnabled (split); sheet->seven.setEnabled (split);
}

//==============================================================================
std::vector<int> ScoreView::targets() const
{
    auto list = chosen;
    std::sort (list.begin(), list.end(), [this] (int a, int b) { return std::pair (startOf (a), (int) notes[a]["pitch"]) < std::pair (startOf (b), (int) notes[b]["pitch"]); });
    return list;
}

void ScoreView::choose (std::vector<int> list)
{
    chosen = std::move (list);
    if (! chosen.empty()) cursor = juce::jlimit (0.0, clipLength, writtenAt (targets().front()));
    refreshTools();
    sheet->repaint();
}

void ScoreView::setWriting (bool on)
{
    writing = on;
    sheet->ghost = false;
    if (on && ! chosen.empty()) { cursor = written.end[(size_t) targets().back()] / 24.0 - offset; chosen.clear(); }
    refreshTools();
    sheet->repaint();
}

void ScoreView::commit()
{
    if (sheet->full) return;
    // The chosen notes stay chosen after the list is put in order.
    std::vector<int> order ((size_t) notes.size());
    std::iota (order.begin(), order.end(), 0);
    std::stable_sort (order.begin(), order.end(), [this] (int a, int b) { return startOf (a) < startOf (b); });
    juce::Array<var> sorted;
    std::vector<int> still;
    for (size_t i = 0; i < order.size(); ++i)
    {
        sorted.add (notes[order[i]]);
        if (std::find (chosen.begin(), chosen.end(), order[i]) != chosen.end()) still.push_back ((int) i);
    }
    notes = sorted;
    chosen = still;
    juce::Array<var> copy;
    for (auto& n : notes) copy.add (n.clone());
    if (! session.setScore (track, id, copy, score.clone(), clipLength)) { known = {}; follow(); }
    else work();
}

var ScoreView::makeNote (int pitch, double at, double length) const
{
    auto* o = new juce::DynamicObject();
    if (sheet->active) o->setProperty ("scoreVoice", sheet->active);
    o->setProperty ("pitch", juce::jlimit (0, 127, pitch));
    o->setProperty ("start", at);
    o->setProperty ("duration", length);
    o->setProperty ("velocity", juce::roundToInt (levelAt (score, at) * 100) / 100.0);
    return var (o);
}

/** Puts a note on the page the way a pencil would: into the chord that is there, or in place of what it covers. */
void ScoreView::write (int pitch, double at, bool intoChord, int staff)
{
    if (session.isRecording()) return;
    double length = value.ticks() / 24.0;
    const auto same = [&] (int i) { return written.staffOf[(size_t) i] == staff && sheet->accepts (i); };
    if (at + length > clipLength + 1.0e-6) { scoreRhythm::Map m (session); clipLength = m.start (m.barAt (clipStart + at + length - 1.e-5)+1) - clipStart; }     // the page grows with the music

    if (intoChord)
    {
        for (int i = notes.size(); --i >= 0;)
            if (same (i) && std::abs (writtenAt (i) - at) < 0.02)
            {
                if ((int) notes[i]["pitch"] == pitch) { chosen = { i }; hear ({ pitch }); return refreshTools(); }
                length = notation::lengthOf (notes[i]);
                at = startOf (i);
            }
    }
    else
        for (int i = notes.size(); --i >= 0;)
            if (same (i))
            {
                const double start = writtenAt (i);
                if (start > at - 0.01 && start < at + length - 0.01) notes.remove (i);
                else if (start < at && endOf (i) > at + 0.01) setWritten (notes[i], at - startOf (i));
            }
    notes.add (makeNote (pitch, at, length));
    chosen.clear();
    chosen.push_back (notes.size() - 1);
    lastPitch = pitch;
    alterNext = false;
    cursor = at + length;
    hear ({ pitch });
    commit();
    if (writing) { chosen.clear(); refreshTools(); }
    reveal ((cursor + offset) * 24 - 1);
}

/** A letter becomes the nearest note of that name, which is what a tune usually does. */
void ScoreView::writeLetter (int letter, bool intoChord)
{
    const int from = spell (lastPitch, key).step;
    int best = letter;
    for (int octave = 0; octave < 11; ++octave) if (std::abs (octave * 7 + letter - from) < std::abs (best - from)) best = octave * 7 + letter;
    double at = cursor;
    if (intoChord)
    {
        double latest = -1;
        for (int i = 0; i < notes.size(); ++i) if (sheet->accepts (i) && writtenAt (i) < cursor - 0.01) latest = juce::jmax (latest, writtenAt (i));
        if (latest < 0) intoChord = false; else at = latest;
        if (intoChord && best <= from) best += 7;                     // chords are built upwards
    }
    int pitch = alterNext ? naturalPitch (best) + (sharpen == 2 ? 0 : sharpen) : pitchAt (best, key);
    if (key.snap && ! alterNext) pitch = key.nearest (pitch);
    int staff = 0;
    if (written.staves.size() > 1) staff = pitch < 60 ? 1 : 0;
    write (juce::jlimit (0, 127, pitch), at, intoChord, staff);
}

void ScoreView::changeValue (Value v)
{
    value = v;
    if (! writing && ! chosen.empty() && ! session.isRecording())
    {
        for (const int i : chosen) setWritten (notes[i], juce::jmin (value.ticks() / 24.0, clipLength - startOf (i)));
        const auto keep = value;
        commit();
        value = keep;
    }
    refreshTools();
}

void ScoreView::move (int steps, int halfSteps)
{
    if (chosen.empty() || session.isRecording()) return;
    std::vector<int> pitches;
    for (const int i : chosen)
    {
        const int was = notes[i]["pitch"], now = halfSteps != 0 || isDrums() ? was + halfSteps + (isDrums() ? steps : 0) : stepwise (was, steps, key);
        if (now < 0 || now > 127) return;
        pitches.push_back (now);
    }
    for (size_t i = 0; i < chosen.size(); ++i) notes[chosen[i]].getDynamicObject()->setProperty ("pitch", pitches[i]);
    lastPitch = pitches.front();
    hear (pitches);
    commit();
}

void ScoreView::alter (int by)
{
    if (writing) { alterNext = ! (alterNext && sharpen == by); sharpen = by; return refreshTools(); }
    std::vector<int> pitches;
    for (const int i : chosen)
    {
        const int pitch = juce::jlimit (0, 127, naturalPitch (spell ((int) notes[i]["pitch"], key).step) + (by == 2 ? 0 : by));
        notes[i].getDynamicObject()->setProperty ("pitch", pitch);
        pitches.push_back (pitch);
    }
    if (pitches.empty()) return;
    hear (pitches);
    commit();
}

void ScoreView::removeChosen()
{
    auto list = chosen;
    if (list.empty() || session.isRecording()) return;
    std::sort (list.rbegin(), list.rend());
    for (const int i : list) notes.remove (i);
    chosen.clear();
    commit();
}

void ScoreView::toggleMark (const String& mark)
{
    if (chosen.empty() || session.isRecording()) return;
    const bool on = ! isMarked (notes[targets().front()], mark);
    for (const int i : chosen) notation::mark (notes[i], mark, on);
    commit();
}

/** The page's loudness changed: every note keeps its own accent and moves with it. */
void ScoreView::reLevel (const var& before)
{
    for (auto& n : notes)
    {
        const double at = n["start"], was = levelAt (before, at), now = levelAt (score, at);
        if (std::abs (was - now) > 1.0e-6)
            n.getDynamicObject()->setProperty ("velocity", juce::jlimit (0.02, 1.0, std::round (SongFile::number (n, "velocity", 0.8) * now / was * 1000) / 1000));
    }
}

static juce::Array<var>& listIn (var& score, const char* name)
{
    if (! score.isObject()) score = var (new juce::DynamicObject());
    if (! score[name].isArray()) score.getDynamicObject()->setProperty (name, juce::Array<var>());
    return *score[name].getArray();
}
static var pair (std::initializer_list<std::pair<const char*, var>> list)
{
    auto* o = new juce::DynamicObject();
    for (auto& [k, v] : list) o->setProperty (k, v);
    return var (o);
}

void ScoreView::setDynamic (const String& mark)
{
    if (chosen.empty() || session.isRecording()) return;
    const auto before = score.clone();
    const double at = startOf (targets().front());
    auto& list = listIn (score, "dynamics");
    for (int i = list.size(); --i >= 0;) if (std::abs ((double) list[i]["at"] - at) < 0.02) list.remove (i);
    if (mark.isNotEmpty()) list.add (pair ({ { "at", at }, { "mark", mark } }));
    reLevel (before);
    commit();
}

/** Takes away the same thing in the same place, so the button is its own opposite. */
static bool takeAway (juce::Array<var>& list, double from, double to, const String& kind)
{
    for (int i = list.size(); --i >= 0;)
        if (std::abs ((double) list[i]["from"] - from) < 0.02 && std::abs ((double) list[i]["to"] - to) < 0.02 && list[i]["kind"].toString() == kind) { list.remove (i); return true; }
    return false;
}

void ScoreView::addHairpin (bool louder_)
{
    const auto list = targets();
    if (list.size() < 2 || session.isRecording()) return;
    const auto before = score.clone();
    double to = 0;
    for (const int i : list) to = juce::jmax (to, startOf (i));
    const double from = startOf (list.front());
    if (to <= from) return;
    auto& all = listIn (score, "hairpins");
    const String kind (louder_ ? "cresc" : "dim");
    if (! takeAway (all, from, to, kind))
    {
        for (int i = all.size(); --i >= 0;) if ((double) all[i]["from"] < to && (double) all[i]["to"] > from) all.remove (i);      // never two at once
        all.add (pair ({ { "from", from }, { "to", to }, { "kind", kind } }));
    }
    reLevel (before);
    commit();
}

void ScoreView::addSlur()
{
    const auto list = targets();
    if (list.size() < 2 || session.isRecording() || startOf (list.back()) <= startOf (list.front())) return;
    const double from = startOf (list.front()), to = startOf (list.back());
    auto& all = listIn (score, "slurs");
    if (! takeAway (all, from, to, {})) all.add (pair ({ { "from", from }, { "to", to } }));
    commit();
}

void ScoreView::fix (int i)
{
    if (! juce::isPositiveAndBelow (i, (int) found.size()) || session.isRecording()) return;
    const auto f = found[(size_t) i];
    if (f.to >= 0 && f.note >= 0)
    {
        notes[f.note].getDynamicObject()->setProperty ("pitch", f.to);
        hear ({ f.to });
        chosen = { f.note };
    }
    else if (f.kind == "Rhythm")
        for (int n = 0; n < notes.size(); ++n)
        {
            const double length = (written.end[(size_t) n] - written.start[(size_t) n]) / 24.0;
            notes[n].getDynamicObject()->setProperty ("start", juce::jmax (0.0, writtenAt (n)));
            setWritten (notes[n], length);
        }
    else return;
    commit();
}

void ScoreView::meterHere (int beats, int unit)
{
    if (sheet->full || session.isRecording()) return;
    scoreRhythm::Map map (session);
    const int bar = map.barAt (clipStart + cursor);
    juce::Array<var> changes;
    if (auto* old = session.song.project["scoreMeters"].getArray())
        for (auto& e : *old) if ((int) e["bar"] != bar) changes.add (e.clone());
    if (beats > 0)
    {
        auto* e = new juce::DynamicObject();
        e->setProperty ("bar",bar); e->setProperty ("beats",beats); e->setProperty ("unit",unit);
        changes.add (var (e));
    }
    session.checkpoint();
    session.song.project.getDynamicObject()->setProperty ("scoreMeters",changes);
    session.dirty = true;
    follow();
    reveal ((cursor + offset)*24);
    session.controlDone();
}

void ScoreView::divideQuarter (int count)
{
    if (sheet->full || session.isRecording() || chosen.size() != 1 || (count != 5 && count != 7)) return;
    int i = chosen.front();
    auto source = notes[i].clone();
    const double at = startOf (i);
    scoreRhythm::Map map (session);
    int bar = map.barAt (clipStart + at);
    const double pos = clipStart + at - map.start (bar);
    if (std::abs (notation::lengthOf (source)-1) > 1.e-6 || std::abs (pos-std::round (pos)) > 1.e-5
        || at+clipStart+1 > map.start (bar+1)+1.e-6) return;
    notes.remove (i); chosen.clear();
    for (int k = 0; k < count; ++k)
    {
        auto n = source.clone();
        auto* o = n.getDynamicObject();
        if (k > 0) { o->removeProperty ("lyric"); o->removeProperty ("chordSymbol"); }
        o->setProperty ("division",count); o->setProperty ("slot",k);
        o->setProperty ("start", at + (double) k/count);
        notation::setWritten (n, 1.0/count);
        chosen.push_back (notes.size()); notes.add (n);
    }
    commit();
}

void ScoreView::addChord (const Next& next)
{
    if (session.isRecording()) return;
    // At the next bar line on from the marker, or in this bar when it is still empty.
    scoreRhythm::Map map (session);
    int measure = map.barAt (clipStart + cursor);
    double bar = map.at (measure).length()/24.;
    double at = map.start (measure) - clipStart;
    const auto taken = [&] (double from) { return std::any_of (in.begin(), in.end(), [&] (auto& n) { return n.start + n.length > from + 0.05 && n.start < from + bar - 0.05; }); };
    while (at < clipLength - 1.0e-6 && taken (at)) { at += bar; bar = map.at (++measure).length()/24.; }
    at = juce::jmax (0.0, at);
    if (at + bar > clipLength) clipLength = at + bar;
    chosen.clear();
    for (const int p : next.pitches) { chosen.push_back (notes.size()); notes.add (makeNote (p, at, bar)); }
    cursor = at;
    hear (next.pitches);
    commit();
    reveal ((at + offset) * 24);
}

void ScoreView::stepAlong (int way, bool extend)
{
    if (notes.isEmpty()) return;
    std::vector<int> all ((size_t) notes.size());
    std::iota (all.begin(), all.end(), 0);
    std::sort (all.begin(), all.end(), [this] (int a, int b) { return std::pair (written.start[(size_t) a], in[(size_t) a].pitch) < std::pair (written.start[(size_t) b], in[(size_t) b].pitch); });
    const auto now = targets();
    int at = way > 0 ? 0 : (int) all.size() - 1;
    if (! now.empty()) at = juce::jlimit (0, (int) all.size() - 1, (int) (std::find (all.begin(), all.end(), way > 0 ? now.back() : now.front()) - all.begin()) + way);
    auto list = extend ? chosen : std::vector<int>();
    if (std::find (list.begin(), list.end(), all[(size_t) at]) == list.end()) list.push_back (all[(size_t) at]);
    choose (list);
    hear ({ in[(size_t) all[(size_t) at]].pitch });
    reveal (written.start[(size_t) all[(size_t) at]]);
}

//==============================================================================
bool ScoreView::keyPressed (const juce::KeyPress& k)
{
    if (sheet->lyric.hasKeyboardFocus (true) || sheet->symbol.hasKeyboardFocus (true)) return false;
    const auto mods = k.getModifiers();
    const auto letter = juce::CharacterFunctions::toLowerCase ((juce::juce_wchar) k.getKeyCode());
    if (onTouch) onTouch();
    if ((! writing && letter == 'f' && mods.isAnyModifierKeyDown() == false) || (sheet->full && k.isKeyCode (juce::KeyPress::escapeKey)))
    { sheet->toggle.onClick(); return true; }
    if (k.isKeyCode (juce::KeyPress::spaceKey) && ! mods.isCommandDown() && ! mods.isCtrlDown() && ! mods.isAltDown())
    {
        if (session.isRecording()) return onKey && onKey (k);
        sheet->transport.toggle (mods.isShiftDown());
        return true;
    }
    if (sheet->full) return true;
    if (! session.isRecording() && ! mods.isCommandDown() && ! mods.isCtrlDown())
    {
        if (k.isKeyCode (juce::KeyPress::escapeKey))                              { if (writing) setWriting (false); else choose ({}); return true; }
        if (k.isKeyCode (juce::KeyPress::upKey) || k.isKeyCode (juce::KeyPress::downKey))
        {
            const int way = k.isKeyCode (juce::KeyPress::upKey) ? 1 : -1;
            if (mods.isShiftDown()) move (0, 12 * way); else if (mods.isAltDown()) move (0, way); else move (way, 0);
            return true;
        }
        if (k.isKeyCode (juce::KeyPress::rightKey) || k.isKeyCode (juce::KeyPress::leftKey))
        {
            const int way = k.isKeyCode (juce::KeyPress::rightKey) ? 1 : -1;
            if (writing) { cursor = juce::jlimit (0.0, clipLength, cursor + way * value.ticks() / 24.0); sheet->repaint(); refreshTools(); reveal ((cursor + offset) * 24); }
            else stepAlong (way, mods.isShiftDown());
            return true;
        }
        if (k.isKeyCode (juce::KeyPress::deleteKey) || k.isKeyCode (juce::KeyPress::backspaceKey))    { removeChosen(); return true; }
        for (auto [c, base] : { std::pair { '1', 96 }, std::pair { '2', 48 }, std::pair { '4', 24 }, std::pair { '8', 12 }, std::pair { '6', 6 }, std::pair { '3', 3 } })
            if (letter == (juce::juce_wchar) c) { changeValue ({ base, value.dots, value.triplet && base < 96 }); return true; }
        if (letter == '.')                                                        { values[6]->triggerClick(); return true; }
        if (letter == 't')                                                        { values[7]->triggerClick(); return true; }
        if (letter == 'v') { sheet->selectVoice ((sheet->active + 1) % 3); return true; }
        if (letter == 'n')                                                        { setWriting (! writing); return true; }
        if (writing && letter == '0')                                             { cursor = juce::jmin (clipLength, cursor + value.ticks() / 24.0); sheet->repaint(); refreshTools(); return true; }
        if (writing && ! isDrums())
            if (const int step = String ("cdefgab").indexOfChar (letter); step >= 0) { writeLetter (step, mods.isShiftDown()); return true; }
        if (juce::CharacterFunctions::isLetterOrDigit (letter) && letter != 'r')  return true;        // the page is for reading: letters don't play here
    }
    if (mods.isCommandDown() && letter == 'a') { std::vector<int> all ((size_t) notes.size()); std::iota (all.begin(), all.end(), 0); choose (all); return true; }
    // Never forward clip editing shortcuts to the arrangement while the score has focus.
    if (mods.isCommandDown() && ! mods.isShiftDown() && String ("xcvde").containsChar (letter))
    {
        if (session.isRecording() || letter == 'e') return true;
        juce::Array<var> block;
        double at = cursor;
        if (letter == 'v') block = sheet->phrase;
        else
        {
            if (chosen.empty()) return true;
            double first = startOf (chosen.front()), last = endOf (chosen.front());
            for (int i : chosen)
            {
                first = std::min (first, startOf (i));
                last = std::max (last, endOf (i));
            }
            for (int i : targets())
            {
                auto n = notes[i].clone();
                n.getDynamicObject()->setProperty ("start", startOf (i) - first);
                block.add (n);
            }
            if (letter != 'd')
            {
                sheet->phrase = block;
                if (letter == 'x') { cursor = first; removeChosen(); }
                return true;
            }
            at = last;
        }
        if (block.isEmpty()) return true;
        // Reject the entire edit if it would double an existing unison.
        for (auto& n : block)
            for (int i = 0; i < notes.size(); ++i)
                if ((int) notes[i]["pitch"] == (int) n["pitch"]
                    && std::abs (startOf (i) - (at + (double) n["start"])) < 1.e-6)
                    return true;
        chosen.clear();
        cursor = at;
        for (auto& source : block)
        {
            auto n = source.clone();
            n.getDynamicObject()->setProperty ("start", at + (double) source["start"]);
            chosen.push_back (notes.size());
            notes.add (n);
            cursor = std::max (cursor, endOf (notes.size() - 1));
        }
        if (cursor > clipLength)
            { scoreRhythm::Map m (session); clipLength = m.start (m.barAt (clipStart + cursor - 1.e-5)+1) - clipStart; }
        commit();
        reveal ((at + offset) * 24);
        return true;
    }
    return onKey && onKey (k);
}

void ScoreView::mouseWheelMove (const juce::MouseEvent& e, const juce::MouseWheelDetails& w)
{
    if (e.mods.isCommandDown()) { if (std::abs (w.deltaY) > 0.01f) (w.deltaY > 0 ? zoomIn : zoomOut).triggerClick(); }
    else view.useMouseWheelMoveIfNeeded (e, w);
}

void ScoreView::hear (const std::vector<int>& pitches)
{
    hush();
    if (session.isPlaying() || session.isRecording()) return;
    for (const int p : pitches) if (sounding.size() < 8) { session.playKey (p, 0.7f, true); sounding.push_back (p); }
    soundsUntil = juce::Time::getMillisecondCounterHiRes() + (pitches.size() > 1 ? 900 : 350);
}
void ScoreView::hush()    { for (const int p : std::exchange (sounding, {})) session.playKey (p, 0, false); }
void ScoreView::timerCallback()    { if (isVisible()) sheet->transport.sync(); if (! sounding.empty() && juce::Time::getMillisecondCounterHiRes() > soundsUntil) hush(); }

void ScoreView::reveal (double tick)
{
    if (const auto* s = systemAt (tick); s != nullptr)
        if (const int y = view.getViewPositionY(); s->top < (float) y || s->top + s->height > (float) (y + view.getViewHeight())) view.setViewPosition (0, juce::jmax (0, (int) s->top - 6));
}

void ScoreView::showPlayhead (double seconds)
{
    if (track < 0) return;
    const double beat = seconds / session.song.secondsPerBeat() - clipStart;
    const double now = beat < 0 || beat > clipLength ? -1 : (beat + offset) * 24;
    if (now == playhead) return;
    const auto* was = playhead < 0 ? nullptr : systemAt (playhead);
    const auto area = [&] (const System* s, double t)
    {
        if (s != nullptr) sheet->repaint (juce::Rectangle<float> (xOf (*s, t) - 2, s->top, 2 * space + 4, s->height).toNearestIntEdges());
    };
    area (was, playhead);
    playhead = now;
    const auto* here = now < 0 ? nullptr : systemAt (now);
    area (here, now);
    if (here != nullptr && session.isPlaying())
    {
        if (here != was) reveal (now);
        const int x = (int) xOf (*here, now);
        if (x < view.getViewPositionX() || x > view.getViewPositionX() + view.getViewWidth() - 12)
            view.setViewPosition (juce::jmax (0, x - view.getViewWidth() / 4), view.getViewPositionY());
    }
}

juce::Point<float> ScoreView::placeOf (int n) const
{
    for (auto& h : heads) if (h.note == n) return h.box.getCentre() + (sheet->getPosition() + view.getPosition()).toFloat();
    return {};
}
juce::Point<float> ScoreView::placeOf (double beat, int step) const
{
    const auto* s = systemAt ((beat + offset) * 24);
    if (s == nullptr) return {};
    int staff = 0;
    if (written.staves.size() > 1 && step < 35) staff = 1;
    return juce::Point<float> (xOf (*s, (beat + offset) * 24) + space * 0.6f, yOf (*s, staff, step)) + (sheet->getPosition() + view.getPosition()).toFloat();
}
