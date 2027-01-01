#pragma once
#include <cmath>
#include <functional>
#include <string>
#include <vector>

namespace studioEngineer {
struct Parameter {
    std::string track, device, key, label, unit;
    double value, low, high;
    bool locked = false;
    bool sameTarget(const Parameter& p) const {
        return track == p.track && device == p.device && key == p.key;
    }
};
enum class Result { applied, unchanged, missing, ambiguous, locked, stale, invalid, busy };
struct Entry {
    Parameter info;
    std::function<void(double)> write;
};
using Registry = std::vector<Entry>;

// Only use the current registry. A previously issued Parameter carries no engine pointers.
inline Result apply(const Registry& live, const Parameter& expected, double value) {
    const Entry* match = nullptr;
    for (auto& entry : live) {
        if (!entry.info.sameTarget(expected)) continue;
        if (match) return Result::ambiguous;
        match = &entry;
    }
    if (!match) return Result::missing;
    const auto& p = match->info;
    if (p.locked || !match->write) return Result::locked;
    if (!std::isfinite(value) || !std::isfinite(p.value) || value < p.low || value > p.high
        || ((p.unit == "switch" || p.unit == "index") && value != std::round(value)))
        return Result::invalid;
    if (expected.value != p.value || expected.unit != p.unit || expected.low != p.low
        || expected.high != p.high || expected.label != p.label || expected.locked) return Result::stale;
    if (value == p.value) return Result::unchanged;
    match->write(value);
    return Result::applied;
}
}

