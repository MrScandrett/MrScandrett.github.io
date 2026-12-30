#pragma once
#include "Common.h"

// Message-thread capture. Beats and linear values are shared with the web editor.
struct AutomationPass
{
    enum Mode { read=1, touch, latch, write };
    using var = juce::var;
    Mode mode = read;
    double value = 0, last = 0;
    juce::Array<var> take;
    bool active() const { return !take.isEmpty(); }

    static var point (double beat, double v)
    {
        var p (new juce::DynamicObject());
        p.getDynamicObject()->setProperty ("b",beat);
        p.getDynamicObject()->setProperty ("v",v);
        return p;
    }
    static double at (const var& points, double beat, double fallback)
    {
        if (!points.size()) return fallback;
        int a=0, b=points.size()-1;
        if (beat<=double(points[a]["b"])) return points[a]["v"];
        if (beat>=double(points[b]["b"])) return points[b]["v"];
        while (b-a>1)
        {
            const int mid=(a+b)/2;
            if (double(points[mid]["b"])<=beat) a=mid; else b=mid;
        }
        const double span=double(points[b]["b"])-double(points[a]["b"]);
        const double v=points[a]["v"];
        return span<=0 ? v : v+(double(points[b]["v"])-v)*(beat-double(points[a]["b"]))/span;
    }
    void sample (double beat, double v)
    {
        last=std::max(0.,beat);
        value=v;
        const int n=take.size();
        if (n && last<=double(take.getLast()["b"])+1.e-6)
            take.set(n-1,point(last,v));
        else if (n>=2 && double(take[n-2]["v"])==v && double(take[n-1]["v"])==v)
            take.set(n-1,point(last,v));
        else take.add(point(last,v));
        // Keep both endpoints and reduce older motion on very long passes.
        if (take.size()>1600)
            for (int i=1199;i>0;i-=2) take.remove(i);
    }
    var merge (const var& before, double fallback, double glide) const
    {
        if (!active()) return before;
        juce::Array<var> result;
        const double start=take[0]["b"], end=take.getLast()["b"];
        const double lead=std::max(0.,start-.001);
        if (auto* old=before.getArray())
            for (auto& p:*old) if (double(p["b"])<lead) result.add(p);
        if (start>0) result.add(point(lead,at(before,lead,fallback)));
        result.addArray(take);
        const double exit=end+(mode==touch ? glide : .001);
        if (mode==touch || (before.size() && double(before[before.size()-1]["b"])>end))
            result.add(point(exit,at(before,exit,fallback)));
        if (auto* old=before.getArray())
            for (auto& p:*old) if (double(p["b"])>exit) result.add(p);
        return var(result);
    }
};
