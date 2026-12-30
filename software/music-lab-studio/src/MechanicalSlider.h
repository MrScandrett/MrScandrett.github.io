#pragma once
#include <juce_gui_basics/juce_gui_basics.h>

// JUCE still owns gesture boundaries, undo notifications, reset and text entry.
// Only pointer motion passes through the detent, never automation or project recall.
struct MechanicalSlider : juce::Slider
{
    void mouseDown (const juce::MouseEvent& e) override
    {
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
