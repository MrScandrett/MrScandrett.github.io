#include "Icons.h"

struct Icon { const char* name; const char* lines; const char* solid; };

static const Icon list[] {
    { "new",       "M6 3h8l5 5v13H6z M14 3v5h5 M12.5 11.5v6 M9.5 14.5h6", "" },
    { "open",      "M3 19V5h6l2 3h8v3 M3 19l3-8h16l-3 8z", "" },
    { "save",      "M4 4h13l3 3v13H4z M8 4v5h7V4 M7 20v-7h10v7", "" },
    { "export",    "M12 15V3 M7.5 7.5L12 3l4.5 4.5 M4 13v7h16v-7", "" },
    { "undo",      "M8 4L3.5 8.5L8 13 M3.5 8.5H14a5.5 5.5 0 0 1 0 11H8", "" },
    { "redo",      "M16 4l4.5 4.5L16 13 M20.5 8.5H10a5.5 5.5 0 0 0 0 11h6", "" },
    { "theme",     "M12 3a9 9 0 1 0 0 18c1.8 0 2.2-1.4 1.5-2.6c-0.8-1.5 0.2-2.9 1.8-2.9h2.2c2 0 3.5-1.5 3.5-3.7C21 6.8 17 3 12 3z",
                   "M6 12a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0z M8.6 7.7a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0z M13.8 7.7a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0z" },
    { "midi",      "M3 6h18v12H3z M7.5 13v5 M12 13v5 M16.5 13v5", "M6.2 6h2.6v7.5H6.2z M10.7 6h2.6v7.5h-2.6z M15.2 6h2.6v7.5h-2.6z" },
    { "audio",     "M4 9.5v5h4l5 4v-13l-5 4z M16 9a4.5 4.5 0 0 1 0 6 M18.5 6a8.6 8.6 0 0 1 0 12", "" },
    { "start",     "M6 5v14", "M19 5v14L8.5 12z" },
    { "play",      "", "M7 4v16l13-8z" },
    { "stop",      "", "M6 6h12v12H6z" },
    { "record",    "", "M5 12a7 7 0 1 0 14 0a7 7 0 1 0-14 0z" },
    { "click",     "M9 3h6l4 18H5z M6.5 16h11 M12 16L19 5.5", "" },
    { "loop",      "M17 2.5l4 4l-4 4 M3 11.5v-1a4 4 0 0 1 4-4h14 M7 21.5l-4-4l4-4 M21 12.5v1a4 4 0 0 1-4 4H3", "" },
    { "mixer",     "M6 3v18 M12 3v18 M18 3v18", "M3.5 13.5h5v4h-5z M9.5 6h5v4h-5z M15.5 11h5v4h-5z" },
    { "notes",     "M9 17.5V5.5l11-2v12", "M3.8 17.5a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0z M14.8 15.5a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0z" },
    { "console",   "M4 3v18 M10 3v18 M16 3v18 M20 3v18 M2 21h20", "M2.2 15h3.6v3H2.2z M8.2 8h3.6v3H8.2z M14.2 12h3.6v3h-3.6z M19 5h2v10h-2z" },
    { "rack",      "M3 4h18v5H3z M3 10.5h18v5H3z M3 17h18v3.5H3z M10 6.5h7 M10 13h7", "M5.5 6.5a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0z M5.5 13a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0z" },
    { "score",     "M2.5 6h19 M2.5 10h19 M2.5 14h19 M2.5 18h19 M14 14V3.5l4 3", "M8.4 14.4a2.8 2.2 0 1 0 5.6 0a2.8 2.2 0 1 0-5.6 0z" },
    { "add",       "M12 5v14 M5 12h14", "" },
    { "split",     "M3.5 6.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0z M3.5 17.5a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0z M8 8L20.5 18.5 M8 16L20.5 5.5", "" },
    { "duplicate", "M9 9h11v11H9z M15 9V4H4v11h5", "" },
    { "delete",    "M4 6.5h16 M9 6.5V3.5h6v3 M6 6.5l1 14h10l1-14 M10 10.5v6 M14 10.5v6", "" },
    { "fit",       "M3 5v14 M21 5v14 M6.5 12h11 M9.5 9l-3 3l3 3 M14.5 9l3 3l-3 3", "" },
};

void icons::put (juce::Component& c, const char* name)
{
    if (c.getProperties()["icon"].toString() == name) return;
    c.getProperties().set ("icon", name);
    c.repaint();
}

bool icons::draw (juce::Graphics& g, const juce::Component& c, juce::Rectangle<float> area, juce::Colour colour)
{
    const auto name = c.getProperties()["icon"].toString();
    if (name.isEmpty()) return false;
    for (auto& i : list)
        if (name == i.name)
        {
            const float size = juce::jmin (22.0f, area.getWidth() - 6, area.getHeight() - 6);
            const auto box = area.withSizeKeepingCentre (size, size);
            const auto fit = juce::AffineTransform::scale (size / 24).translated (box.getPosition());
            g.setColour (colour);
            g.strokePath (juce::Drawable::parseSVGPath (i.lines), { 1.9f, juce::PathStrokeType::curved, juce::PathStrokeType::rounded }, fit);
            g.fillPath (juce::Drawable::parseSVGPath (i.solid), fit);
            return true;
        }
    jassertfalse;       // no icon has that name
    return false;
}
