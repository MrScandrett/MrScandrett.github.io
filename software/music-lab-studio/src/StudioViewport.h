#pragma once
#include "MainView.h"

// Transform the main editor only. Keep all controls reachable at high zoom.
struct StudioViewport final : juce::Component, private juce::FocusChangeListener
{
    juce::Viewport viewport;
    juce::Component canvas;
    MainView editor;
    explicit StudioViewport(Session& session, bool loadPreferences=true):editor(session)
    {
        addAndMakeVisible(viewport);
        viewport.setViewedComponent(&canvas,false);
        viewport.setScrollOnDragMode(juce::Viewport::ScrollOnDragMode::never);
        canvas.addAndMakeVisible(editor);
        if(loadPreferences)editor.restoreAccess();
        editor.onScale=[this]{resized();};
        setSize(editor.getWidth(),editor.getHeight());
        juce::Desktop::getInstance().addFocusChangeListener(this);
    }
    ~StudioViewport() override
    {
        juce::Desktop::getInstance().removeFocusChangeListener(this);
        editor.onScale=nullptr;
        viewport.setViewedComponent(nullptr,false);
    }
    void resized() override
    {
        viewport.setBounds(getLocalBounds());
        const float scale=editor.interfaceScale/100.f;
        int w=getWidth(),h=getHeight(),bar=viewport.getScrollBarThickness();
        if(w<960*scale)h-=bar;
        if(h<460*scale)w-=bar;
        if(w<960*scale)h=getHeight()-bar;
        editor.setSize(juce::jmax(960,int(w/scale)),juce::jmax(460,int(h/scale)));
        editor.setTransform(juce::AffineTransform::scale(scale));
        canvas.setSize(int(std::ceil(editor.getWidth()*scale)),int(std::ceil(editor.getHeight()*scale)));
        globalFocusChanged(juce::Component::getCurrentlyFocusedComponent());
    }
    void globalFocusChanged(juce::Component* target) override
    {
        editor.repaint();
        if(!target || !editor.isParentOf(target))return;
        for(auto* p=target->getParentComponent();p && p!=this;p=p->getParentComponent())
            if(auto* vp=dynamic_cast<juce::Viewport*>(p))
                if(auto* content=vp->getViewedComponent(); content && content->isParentOf(target)){
                    auto rect=content->getLocalArea(target,target->getLocalBounds()).expanded(4);
                    auto area=vp->getViewArea();
                    auto offset=[](int low,int high,int start,int end){
                        if(low<start)return low;
                        return high>end?start+high-end:start;
                    };
                    vp->setViewPosition(offset(rect.getX(),rect.getRight(),area.getX(),area.getRight()),
                                        offset(rect.getY(),rect.getBottom(),area.getY(),area.getBottom()));
                }
    }
};
