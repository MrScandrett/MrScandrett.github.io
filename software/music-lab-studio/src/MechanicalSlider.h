#pragma once
#include <juce_audio_basics/juce_audio_basics.h>
#include <juce_gui_basics/juce_gui_basics.h>

// JUCE still owns gesture boundaries, undo notifications, reset and text entry.
// Only pointer motion passes through the detent, never automation or project recall.
struct MechanicalSlider : juce::Slider
{
    enum Unit { raw, gainDb, panPercent } unit=raw;
    double display(double v) const {return unit==gainDb?juce::Decibels::gainToDecibels(v,-100.):unit==panPercent?v*100:v;}
    bool enterValue(juce::String text)
    {
        text=text.trim();
        if(text.isEmpty() || !isEnabled())return false;
        char* end=nullptr;
        const auto n=std::strtod(text.toRawUTF8(),&end);
        if(*end || !std::isfinite(n) || n<display(getMinimum()) || n>display(getMaximum())+1.e-6)return false;
        commit(unit==gainDb?juce::Decibels::decibelsToGain(n,-100.):unit==panPercent?n/100:n);
        return true;
    }
    void commit(double v)
    {
        if(!isEnabled() || v==getValue())return;
        if(onDragStart)onDragStart();
        setValue(v,juce::sendNotificationSync);
        if(onDragEnd)onDragEnd();
    }
    void precisionMenu()
    {
        juce::PopupMenu menu;
        menu.addItem(1,"Enter value...");
        menu.addItem(2,"Reset to default",isDoubleClickReturnEnabled());
        menu.addItem(3,"Copy value");
        menu.addItem(4,"Paste value");
        menu.showMenuAsync(juce::PopupMenu::Options().withTargetComponent(this),[self=juce::Component::SafePointer<MechanicalSlider>(this)](int action){
            if(!self || !self->isEnabled())return;
            const auto current=juce::String(self->display(self->getValue()),6);
            if(action==2)self->commit(self->getDoubleClickReturnValue());
            if(action==3)juce::SystemClipboard::copyTextToClipboard(current);
            if(action==4 && !self->enterValue(juce::SystemClipboard::getTextFromClipboard()))juce::LookAndFeel::getDefaultLookAndFeel().playAlertSound();
            if(action!=1)return;
            const auto unitLabel=self->unit==gainDb?"Gain in dB (-100 mutes)":self->unit==panPercent?"Pan % (negative is left)":"Parameter value";
            auto* box=new juce::AlertWindow(unitLabel,juce::String(self->display(self->getMinimum()),3)+" to "+juce::String(self->display(self->getMaximum()),3),juce::MessageBoxIconType::NoIcon);
            box->addTextEditor("value",current);
            box->addButton("Apply",1,juce::KeyPress(juce::KeyPress::returnKey));
            box->addButton("Cancel",0,juce::KeyPress(juce::KeyPress::escapeKey));
            box->enterModalState(true,juce::ModalCallbackFunction::create([box,self](int result){
                if(result && self && !self->enterValue(box->getTextEditorContents("value")))juce::LookAndFeel::getDefaultLookAndFeel().playAlertSound();
            }),true);
        });
    }
    bool keyPressed(const juce::KeyPress& k) override
    {
        if(k==juce::KeyPress::returnKey){precisionMenu();return true;}
        if(k==juce::KeyPress::backspaceKey && isDoubleClickReturnEnabled()){commit(getDoubleClickReturnValue());return true;}
        return Slider::keyPressed(k);
    }
    void mouseDown (const juce::MouseEvent& e) override
    {
        if(e.mods.isPopupMenu()){precisionMenu();return;}
        last = e.position;
        position = valueToProportionOfLength (getValue());
        fine = e.mods.isShiftDown();
        const bool vertical = isVertical();
        span = isRotary() ? 205.0 : juce::jmax (1, (vertical ? getHeight() : getWidth())
                                      - 2 * getLookAndFeel().getSliderThumbRadius (*this));
        if (!isRotary())
        {
            const auto distance = std::abs ((vertical ? last.y : last.x) - getPositionOfValue (getValue()));
            setSliderSnapsToMousePosition (!fine && distance > getLookAndFeel().getSliderThumbRadius (*this) + 1);
        }
        jump = !isRotary() && getSliderSnapsToMousePosition();
        engaged = false;
        dragging = true;
        repaint();
        Slider::mouseDown (e);
    }

    void mouseDrag (const juce::MouseEvent& e) override
    {
        if(!dragging)return;
        const auto delta = e.position - last;
        last = e.position;
        if (fine != e.mods.isShiftDown())
        {
            fine = e.mods.isShiftDown();
            position = valueToProportionOfLength (getValue());
            engaged = false;
        }
        const double travel = isRotary() ? delta.x - delta.y : isVertical() ? -delta.y : delta.x;
        position = juce::jlimit (0., 1., position + travel / (fine ? span * 5 : span));
        moved = travel != 0;
        Slider::mouseDrag (e);
    }

    void mouseUp (const juce::MouseEvent& e) override
    {
        if(!dragging)return;
        dragging = moved = false;
        repaint();
        Slider::mouseUp (e);
    }

    double snapValue (double attempted, DragMode mode) override
    {
        if (!dragging || mode == notDragging) return attempted;
        if (jump) { position = valueToProportionOfLength (attempted); jump = false; }
        else if (!moved) return getValue();
        const bool symmetric = getMinimum() < 0 && getMaximum() == -getMinimum();
        if (!fine && (symmetric || unity > 0))
        {
            const auto stop = symmetric ? 0. : unity;
            const auto distance = std::abs (position - valueToProportionOfLength (stop));
            engaged = distance < juce::jmin (.025, (engaged ? 4. : 2.5) / span);
            if (engaged) return stop;
        }
        return proportionOfLengthToValue (position);
    }

    double unity = 0;
private:
    juce::Point<float> last;
    double span = 205, position = 0;
    bool fine = false, jump = false, moved = false, engaged = false, dragging = false;
};
