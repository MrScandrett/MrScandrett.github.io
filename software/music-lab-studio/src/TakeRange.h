#pragma once
#include <algorithm>

// Half-open beat ranges. Ignore floating-point slivers at shared boundaries.
struct TakeRange
{
    double start, end;
    bool valid() const { return end - start > 1.e-8; }
    TakeRange intersect (TakeRange b) const { return { std::max (start, b.start), std::min (end, b.end) }; }
};
