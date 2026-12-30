#pragma once
#include <juce_graphics/juce_graphics.h>

// All surfaces share an upper-left softbox. Geometry stays in logical points.
namespace studioFinish
{
using namespace juce;
using Area = Rectangle<float>;

inline void panel (Graphics& g, Area r, bool brushed)
{
    if (r.isEmpty()) return;
    Graphics::ScopedSaveState state (g);
    ColourGradient wash (Colours::white.withAlpha (.105f), r.getTopLeft(),
                         Colours::black.withAlpha (.19f), r.getBottomRight(), false);
    wash.addColour (.38, Colours::white.withAlpha (.012f));
    wash.addColour (.7, Colours::black.withAlpha (.035f));
    g.setGradientFill (wash);
    g.fillRoundedRectangle (r, 3);
    // A repeatable tile avoids flicker and per-frame random noise on meter updates.
    static const auto makeTile = [] (bool lines)
    {
        Image tile (Image::ARGB, 192, 64, true, SoftwareImageType());
        Random rng (20891);
        for (int y=0; y<64; ++y)
            for (int x=0; x<192;)
            {
                const int end = jmin (192, x + (lines ? 4 + rng.nextInt (48) : 1));
                const auto c = (rng.nextBool() ? Colours::white : Colours::black)
                                   .withAlpha (rng.nextFloat() * (lines ? .054f : .035f));
                while (x<end) tile.setPixelAt (x++,y,c);
            }
        return tile;
    };
    static const auto grain = makeTile (true), powder = makeTile (false);
    g.setTiledImageFill (brushed ? grain : powder, 0, 0, 1.f);
    g.fillRoundedRectangle (r.reduced (1), 3);
    g.setColour (Colours::white.withAlpha (.23f));
    g.drawHorizontalLine (roundToInt (r.getY()),r.getX()+3,r.getRight()-3);
    g.setColour (Colours::black.withAlpha (.48f));
    g.drawHorizontalLine (roundToInt (r.getBottom())-1,r.getX()+3,r.getRight()-3);
}

inline void fastener(Graphics& g,float x,float y,float radius)
{
    const Point<float> c(x,y);
    const auto rim=Area(radius*2,radius*2).withCentre(c);
    g.setGradientFill(ColourGradient(Colour(0xff06090d),rim.getTopLeft(),Colour(0xff84929c),rim.getBottomRight(),false));
    g.fillEllipse(rim);
    g.setGradientFill(ColourGradient(Colour(0xffc0c9cf),rim.getTopLeft(),Colour(0xff17202a),rim.getBottomRight(),false));
    g.fillEllipse(rim.reduced(radius*.24f));
    Path socket;
    socket.addPolygon(c,6,radius*.4f,.24f);
    g.setColour(Colour(0xff10151a));g.fillPath(socket);
}

inline void metal(Graphics& g,Area r)
{
    if(r.getWidth()<5 || r.getHeight()<5)return;
    Graphics::ScopedSaveState save(g);
    ColourGradient edge(Colours::white.withAlpha(.18f),r.getTopLeft(),Colours::black.withAlpha(.56f),r.getTopRight(),false);
    edge.addColour(.045,Colours::white.withAlpha(.03f));
    edge.addColour(.34,Colours::white.withAlpha(.08f));
    edge.addColour(.94,Colours::black.withAlpha(.08f));
    g.setGradientFill(edge);g.fillRoundedRectangle(r,3);
    panel(g,r,true);
    g.setColour(Colours::white.withAlpha(.23f));g.drawVerticalLine(roundToInt(r.getX()+1),r.getY()+3,r.getBottom()-3);
    g.setColour(Colours::black.withAlpha(.63f));g.drawVerticalLine(roundToInt(r.getRight()-1),r.getY()+3,r.getBottom()-3);
}

inline void blank(Graphics& g,Area r)
{
    if(r.getWidth()<52 || r.getHeight()<100)return;
    Graphics::ScopedSaveState save(g);
    g.setColour(Colour(0xff27313b));g.fillRoundedRectangle(r,3);
    metal(g,r);
    for(float x:{r.getX()+11,r.getRight()-11})
        for(float y:{r.getY()+11,r.getBottom()-11})fastener(g,x,y,5);
    const int n=jmin(14,int((r.getWidth()-24)/10));
    for(float y:{r.getY()+38,r.getBottom()-38})
        for(int i=0;i<n;++i){
            Area slot=Area(4,21).withCentre({r.getCentreX()+(i-(n-1)*.5f)*10,y});
            g.setColour(Colour(0xff56616b));g.fillRoundedRectangle(slot.translated(0,1),2);
            g.setColour(Colour(0xff0c1015));g.fillRoundedRectangle(slot,2);
        }
    if(r.getWidth()>106 && r.getHeight()>170){
        g.setFont(FontOptions(11.f,Font::bold));
        auto label=r.withSizeKeepingCentre(106,20);
        g.setColour(Colours::white.withAlpha(.18f));g.drawText("MUSIC LAB",label.translated(0,1),Justification::centred);
        g.setColour(Colours::black.withAlpha(.58f));g.drawText("MUSIC LAB",label,Justification::centred);
    }
}

inline void grip (Graphics& g, Area r, Colour base)
{
    if (r.getWidth()<6) return;
    Graphics::ScopedSaveState state (g);
    g.setColour (Colours::black.withAlpha (.44f));
    g.fillEllipse (r.translated (.6f,1.4f));
    g.setGradientFill (ColourGradient (base.brighter (.45f),r.getTopLeft(),
                                      base.darker (.8f),r.getBottomRight(),false));
    g.fillEllipse (r);
    const auto face = r.reduced (jmax (1.f,r.getWidth()*.115f));
    if(r.getWidth()>=18){
        const int count=jlimit(20,80,int(r.getWidth()*1.25f));
        const auto c=r.getCentre();
        for(int i=0;i<count;++i){
            const float a=MathConstants<float>::twoPi*i/count;
            const auto inner=c.getPointOnCircumference(face.getWidth()*.5f,a);
            const auto outer=c.getPointOnCircumference(r.getWidth()*.49f,a);
            g.setColour(Colours::black.withAlpha(.65f));g.drawLine({inner,outer},1.f);
            g.setColour(Colours::white.withAlpha(.12f+.10f*std::cos(a+.78f)));
            g.drawLine({inner.translated(.8f,0),outer.translated(.8f,0)},.65f);
        }
    }
    g.setGradientFill (ColourGradient (base.brighter (.14f),face.getTopLeft(),
                                      base.darker (.29f),face.getBottomRight(),false));
    g.fillEllipse (face);
    g.setColour (Colours::black.withAlpha (.42f));
    g.drawEllipse (face,.8f);
    g.setColour (Colours::white.withAlpha (.15f));
    g.drawEllipse (face.reduced (.85f),.65f);
}

inline void glass (Graphics& g, Area r)
{
    Graphics::ScopedSaveState state (g);
    ColourGradient glassLight (Colours::white.withAlpha (.21f),r.getTopLeft(),
                               Colours::black.withAlpha (.09f),r.getBottomRight(),false);
    glassLight.addColour (.36,Colours::white.withAlpha (.065f));
    glassLight.addColour (.375,Colours::transparentWhite);
    g.setGradientFill (glassLight);
    g.fillRoundedRectangle (r,3);
    g.setColour (Colours::black.withAlpha (.36f));
    g.drawRoundedRectangle (r.reduced (.8f),3,1.6f);
    g.setColour (Colours::white.withAlpha (.26f));
    g.drawHorizontalLine (roundToInt (r.getBottom())-1,r.getX()+3,r.getRight()-3);
}
}
