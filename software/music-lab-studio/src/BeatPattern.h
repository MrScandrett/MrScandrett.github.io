#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <vector>

namespace studioBeat {
inline constexpr int pitches[] {36,38,42,46,39,45,50,51};
inline constexpr const char* names[] {"Kick","Snare","Closed hat","Open hat","Clap","Low tom","High tom","Ride"};
struct Hit { int velocity = 0, gate = 45, shift = 0; };
struct Event { int pitch; double start, duration, velocity; };
struct Pattern
{
    std::array<std::array<Hit,16>,8> cells {};
    int swing = 0;
    static double position (int step, int swingAmount, int shift)
    {
        const auto delay = step % 2 ? std::clamp (swingAmount,0,100) / 300.0 : 0.0;
        return std::clamp ((step + delay + std::clamp (shift,-25,25) / 100.0) / 4, 0.0, 3.999);
    }
    std::vector<Event> events() const
    {
        std::vector<Event> out;
        for (int r=0; r<8; ++r)
            for (int i=0; i<16; ++i)
            {
                const auto h=cells[r][i];
                if (h.velocity<=0) continue;
                const auto t=position(i,swing,h.shift);
                out.push_back ({pitches[r], t, std::min (4-t, std::clamp(h.gate,5,100)/400.0), std::min(h.velocity,127)/127.0});
            }
        std::stable_sort (out.begin(),out.end(),[] (auto a, auto b) {return a.start<b.start;});
        return out;
    }
    void rotate (int row, bool right)
    {
        auto& a=cells.at(row);
        std::rotate (a.begin(),a.begin()+(right?15:1),a.end());
    }
    static Pattern preset (int id)
    {
        Pattern p;
        if (id==0) return p;
        for (int i=0;i<16;++i)
        {
            if (i%(id==3?1:2)==0) p.cells[2][i].velocity=i%4==0?92:i%2==0?70:42;
            if (i==4 || i==12) p.cells[id==2?4:1][i].velocity=108;
            if (id==2 ? i%4==0 : (i==0 || i==8 || (id==3 && (i==3 || i==10)))) p.cells[0][i].velocity=114;
        }
        if (id==3) p.swing=60;
        return p;
    }
};
}
