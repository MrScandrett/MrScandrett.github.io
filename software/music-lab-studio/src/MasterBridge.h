#pragma once
struct MasterBridge : juce::Component, juce::SettableTooltipClient
{
    Session& session;
    explicit MasterBridge(Session& s):session(s)
    {
        setTitle("Master VU and stereo correlation");
        setTooltip("Before master fader. 0 VU = -18 dBFS sine peak. Red lamps hold overloads until Clear peaks. Negative correlation warns of mono cancellation.");
    }
    void paint(juce::Graphics& g) override
    {
        auto stages=session.stages(Session::masterIndex);
        auto* p=stages.isEmpty()?nullptr:stages.getReference(stages.size()-1).in;
        auto r=getLocalBounds().reduced(2);
        g.setColour(juce::Colour(0xff101618));g.fillRoundedRectangle(r.toFloat(),4);
        auto phase=r.removeFromRight(94).reduced(5,1);
        auto rho=p?p->correlation():2.f;
        g.setFont(11.f);
        g.setColour(juce::Colours::white);
        g.drawText("PRE / CORR",phase.removeFromTop(16),juce::Justification::centred);
        g.setColour(rho<0?juce::Colour(0xffff8663):juce::Colour(0xff72ffdc));
        g.drawText(rho>1?juce::String("--"):juce::String(rho,2),phase.removeFromBottom(16),juce::Justification::centred);
        auto bar=phase.withSizeKeepingCentre(80,5);
        g.setColour(juce::Colour(0xff934739));g.fillRect(bar.removeFromLeft(40));
        g.setColour(juce::Colour(0xff357560));g.fillRect(bar);
        g.setColour(juce::Colours::white);
        g.fillRect(bar.getX(),bar.getY(),1,5);
        if(rho<=1)g.fillRect(bar.getX()+juce::roundToInt(39*rho)-1,bar.getY()-3,3,11);
        int width=r.getWidth()/2;
        for(int ch:{0,1})
        {
            auto face=r.removeFromLeft(width).reduced(3).toFloat();
            auto centre=face.getCentreX(), bottom=face.getBottom()-3;
            g.setGradientFill(juce::ColourGradient(juce::Colour(0xffc79659),0,face.getY(),juce::Colour(0xffffebbb),0,bottom,false));
            g.fillRoundedRectangle(face,3);
            auto mark=[&](float db){
                float a=-.94f+1.88f*juce::jlimit(0.f,1.f,std::pow(10.f,(db-3)/20.f));
                return juce::Point<float>(centre+57*std::sin(a),bottom-(face.getHeight()-10)*std::cos(a));
            };
            auto start=mark(-40);
            for(int i=-159;i<=12;++i){
                auto end=mark(i*.25f);
                g.setColour(i>0?juce::Colour(0xffab3020):juce::Colour(0xff493524));
                g.drawLine(juce::Line<float>(start,end),i>0?2.2f:1.f);
                start=end;
            }
            for(int db:{-30,-20,-10,-7,-5,-3,-2,-1,0,1,2,3}){
                auto m=mark((float)db);
                g.setColour(db>=0?juce::Colour(0xffab3020):juce::Colour(0xff382517));
                g.drawLine(m.x,m.y,m.x,m.y+5,1.4f);
                if(db==0 || db==-10)g.drawText(juce::String(db),juce::Rectangle<float>(m.x-10,m.y+4,20,12),juce::Justification::centred);
            }
            g.setColour(juce::Colour(0xff37251c));
            g.drawText(ch?"R":"L",face.removeFromTop(14).reduced(4,0),juce::Justification::centredLeft);
            g.drawText("VU",face.reduced(4,0).withHeight(13).withY(bottom-11),juce::Justification::centredLeft);
            g.drawLine(juce::Line<float>({centre,bottom},mark(p?p->level[ch]+18:-100)),1.7f);
            g.fillEllipse(centre-4,bottom-4,8,7);
            g.setColour(session.masterLevels.led[ch].high>=0?juce::Colour(0xffff3019):juce::Colour(0xff632d1d));
            g.fillEllipse(face.getRight()-12,face.getY()-10,8,8);
        }
    }
};
