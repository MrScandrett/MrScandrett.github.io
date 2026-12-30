// Kaleido 8 without the app. kaleido.mjs builds and runs this: it reads sound and settings and writes what the unit makes of them,
// for comparing with the website's engine. With "--tables" it only checks its own limits.
#include "../src/Kaleido.h"
#include <cstdio>
#include <memory>

int main (int argc, char** argv)
{
    auto unit = std::make_unique<Kaleido>();
    if (argc < 5)
    {
        Kaleido::Settings s;
        for (auto& v : s.v) v = 1e9;
        s.tidy();
        const bool ok = s.type (0) == 8 && s.v[kaleido::kA1] == 1000 && s.v[kaleido::kLfoTo] == 14 && s.v[kaleido::kLevel] == 12;
        s = {};
        s.load (0, 5);
        std::puts (ok && s.v[kaleido::kA2] == 4 && s.program() == -1 && Kaleido::Settings().program() == 0 ? "ok" : "FAIL limits");
        return 0;
    }
    // rate, input (raw stereo floats, left then right), settings (one line per change: sample, then every value), output
    const double rate = std::atof (argv[1]);
    std::vector<float> sound;
    if (auto* f = std::fopen (argv[2], "rb")) { float x; while (std::fread (&x, 4, 1, f) == 1) sound.push_back (x); std::fclose (f); }
    const int size = (int) sound.size() / 2;
    auto *l = sound.data(), *r = sound.data() + size;
    auto* changes = std::fopen (argv[3], "r");
    int next = -1;
    Kaleido::Settings s, coming;
    const auto read = [&] { if (std::fscanf (changes, "%d", &next) != 1) { next = -1; return; } for (auto& v : coming.v) if (std::fscanf (changes, "%lf", &v) != 1) next = -1; };
    read();
    unit->prepare (rate);
    for (int i = 0; i < size;)
    {
        while (next >= 0 && next <= i) { s = coming; s.on = true; read(); }
        int n = std::min ({ size - i, 37 + i % 200, next > i ? next - i : size });
        unit->render (l + i, r + i, n, s);
        i += n;
    }
    auto* f = std::fopen (argv[4], "wb");
    std::fwrite (sound.data(), 4, sound.size(), f);
    std::fclose (f);
}
