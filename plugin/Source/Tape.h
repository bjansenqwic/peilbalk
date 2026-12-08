#pragma once
// Tape-effect van Peilbalk: 1-op-1 overgezet uit TapeCore in src/core.js.
// Wow (langzame toonhoogtezwaai), flutter (snelle zwaai), saturatie (asymmetrische tanh),
// slijtage (hoogafval) en ruis. Vaste vertraging van 8 ms zodat de host die kan compenseren.
#include <vector>
#include <cmath>
#include <cstdint>
#include <algorithm>

struct TapeParams { float wow = 0, flutter = 0, sat = 0, hiss = 0, age = 0; };

class TapeCore
{
public:
    void prepare (double sampleRate)
    {
        sr = sampleRate;
        N = 1; while (N < (int) (sr * 0.12)) N <<= 1;
        bufL.assign ((size_t) N, 0.0f); bufR.assign ((size_t) N, 0.0f);
        w = 0; t = 0; walk = 0; lp[0] = lp[1] = 0; hn[0] = hn[1] = 0; seed = 987654321u;
        base = std::round (sr * 0.008);
    }
    int latencySamples() const { return (int) base; }

    // Verwerkt n samples. dryL/dryR krijgen het onbewerkte signaal met dezelfde vertraging (voor de mix).
    void process (const float* L, const float* R, float* oL, float* oR, float* dryL, float* dryR, int n, const TapeParams& p)
    {
        const double TW = 2.0 * M_PI;
        const int m = N - 1;
        const double wd = p.wow * sr * 0.0022, fd = p.flutter * sr * 0.00025, drive = 1.0 + p.sat * 5.0, td = std::tanh (drive),
                     asym = 0.08 * p.sat, dc = std::tanh (asym) / td, comp = 1.0 / (1.0 + p.sat * 0.3),
                     fc = std::min (19000.0 - p.age * 14000.0, sr * 0.45), lpk = 1.0 - std::exp (-TW * fc / sr),
                     hg = p.hiss > 0 ? std::pow (10.0, (-80.0 + p.hiss * 44.0) / 20.0) : 0.0, dt = 1.0 / sr;
        const bool active = p.wow > 0 || p.flutter > 0 || p.sat > 0 || p.hiss > 0 || p.age > 0;

        for (int i = 0; i < n; ++i)
        {
            bufL[(size_t) w] = L[i]; bufR[(size_t) w] = R[i];
            t += dt; if ((w & 63) == 0) walk = walk * 0.995 + rnd() * 0.015;
            // droog signaal met precies de basisvertraging
            int di = (w - (int) base) & m;
            dryL[i] = bufL[(size_t) di]; dryR[i] = bufR[(size_t) di];
            if (! active) { oL[i] = dryL[i]; oR[i] = dryR[i]; w = (w + 1) & m; continue; }

            const double wowv = std::sin (TW * 0.55 * t) * 0.7 + std::sin (TW * 0.23 * t + 1.3) * 0.3 + walk,
                         fl = std::sin (TW * 6.7 * t) + 0.5 * std::sin (TW * 11.3 * t + 0.7);
            double rp = w - (base + wd * wowv + fd * fl);
            while (rp < 0) rp += N;
            const int i0 = (int) std::floor (rp); const double fr = rp - i0; const int a = i0 & m, b = (i0 + 1) & m;
            double l = bufL[(size_t) a] + (bufL[(size_t) b] - bufL[(size_t) a]) * fr,
                   r = bufR[(size_t) a] + (bufR[(size_t) b] - bufR[(size_t) a]) * fr;
            if (p.sat > 0) { l = (std::tanh (drive * l + asym) / td - dc) * comp; r = (std::tanh (drive * r + asym) / td - dc) * comp; }
            lp[0] += (l - lp[0]) * lpk; lp[1] += (r - lp[1]) * lpk; l = lp[0]; r = lp[1];
            if (hg > 0) { const double x = rnd(), y = rnd(); l += (x - hn[0] * 0.6) * hg; r += (y - hn[1] * 0.6) * hg; hn[0] = x; hn[1] = y; }
            oL[i] = (float) l; oR[i] = (float) r;
            w = (w + 1) & m;
        }
        // tijdsteller begrenzen zodat de sinussen nauwkeurig blijven
        if (t > 3600.0) t -= 3600.0;
    }

private:
    double rnd() { seed = seed * 1664525u + 1013904223u; return seed / 4294967296.0 * 2.0 - 1.0; }
    double sr = 48000, t = 0, walk = 0, lp[2] {}, hn[2] {}, base = 384;
    int N = 8192, w = 0;
    uint32_t seed = 987654321u;
    std::vector<float> bufL, bufR;
};
