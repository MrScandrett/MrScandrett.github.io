#include "../src/PlaybackQuality.h"
#include <cassert>
#include <cstdio>

int main()
{
    PlaybackQuality q;
    assert (q.live (8,0) == 8);
    q.reset (q.tracking,512,48000);
    assert (q.live (1,0) == 1 && q.live (8,0) == 2 && q.live (4,8) == 8);
    assert (!q.sample (false,128,48000,.9,1));
    q.reset (q.adaptive,64,48000);
    assert (q.ceiling == 2);
    q.reset (q.adaptive,128,48000);
    assert (q.ceiling == 4);
    q.reset (q.adaptive,128,96000);
    assert (q.ceiling == 2);
    q.reset (q.adaptive,512,48000);
    assert (q.ceiling == 8);
    for (int i=0; i<4; ++i) assert (!q.sample (true,512,48000,.9,0));
    assert (q.pending == 8);
    assert (!q.sample (true,512,48000,.9,0) && q.ceiling == 8 && q.pending == 4);
    assert (q.sample (false,512,48000,.1,0) && q.ceiling == 4);
    assert (!q.sample (true,512,48000,.3,1) && q.ceiling == 4 && q.pending == 2);
    assert (q.sample (false,512,48000,.1,1) && q.ceiling == 2);
    for (int i=0;i<149;++i) assert (!q.sample (true,512,48000,.1,1));
    assert (q.pending == 2);
    assert (!q.sample (true,512,48000,.1,1) && q.pending == 4 && q.ceiling == 2);
    assert (q.sample (false,512,48000,.1,1) && q.ceiling == 4);
    assert (q.sample (false,64,48000,.1,1) && q.ceiling == 2);
    std::puts ("Quality modes, pins, buffer limits, sustained load, dropout response and deferred recovery passed");
}
