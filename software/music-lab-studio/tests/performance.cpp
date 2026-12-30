// Offline, single-threaded workload. Each insert processes its own stereo track.
#include "../src/TubePre.h"
#include "../src/FilteredDrive.h"
#include <chrono>
#include <cstdio>
#include <vector>
struct Voice
{
    FilteredDrive bank;
    TubePre pre;
    float left[512], right[512];
};
int main()
{
    using Clock = std::chrono::steady_clock;
    constexpr double rate = 48000;
    double checksum = 0;
    std::puts ("Mode,Frames,Inserts,RateHz,Factor,MeanMs,PeakMs,MeanBudgetPercent,PeakBudgetPercent,InsertLatencyFrames");
    for (int n : {64,128,512})
        for (int count : {1,8,32})
            for (int factor : {2,4,8})
            {
                std::vector<Voice> voices (count);
                TubePre::Settings settings;
                settings.on = true;
                settings.value[TubePre::model] = 2;
                settings.value[0] = 12;
                double total = 0, peak = 0;
                const int iterations = std::max (12, 6144/n);
                for (int i=-4;i<iterations;++i)
                {
                    for (int j=0; j<count; ++j)
                        for (int k=0;k<n;++k)
                        {
                            voices[j].left[k] = .41f*std::sin (float ((i*n+k)*.17+j));
                            voices[j].right[k] = .35f*std::sin (float ((i*n+k)*.13+j));
                        }
                    const auto start = Clock::now();
                    for (auto& v : voices)
                        v.bank.run (v.left, v.right, n, factor, [&] (float* l, float* r, int frames)
                        {
                            v.pre.render (l, r, frames, rate*factor, settings, true);
                        });
                    const double ms = std::chrono::duration<double,std::milli> (Clock::now()-start).count();
                    for (auto& v : voices) checksum += v.left[n-1]+v.right[n-1];
                    if (i>=0) { peak = std::max (peak,ms); total += ms; }
                }
                const double budget = 1000*n/rate;
                std::printf ("%s,%d,%d,48000,%d,%.5f,%.5f,%.2f,%.2f,%d\n",factor==2?"Tracking":factor==4?"Balanced":"High",n,count,factor,total/iterations,peak,total/iterations*100/budget,peak*100/budget,FilteredDrive::latency (factor));
            }
    std::fprintf (stderr,"Output checksum %.9f\n", checksum);
    return std::isfinite (checksum) ? 0 : 1;
}
