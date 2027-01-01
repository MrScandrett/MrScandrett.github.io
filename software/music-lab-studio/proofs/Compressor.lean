/-!
# FET compressor

Everything here is in dB. `x` is how far the input is over the threshold, `r` is the gain reduction,
`R` is the ratio, `s` is the slope 1 - 1/R and `k` is half the knee width.
The code measures the signal after the reduction (`pre` includes it), so its `over` is `x - r`. That step uses
logarithms and is taken as given here.

Copied from src/Fet76.h:
```cpp
const double slope = 1-1/ratios[mode], knee = mode==4 ? 1.5 : 5;
```
```cpp
const double pre = drive*std::pow (10.,-reduction/20);
```
```cpp
const double sensed = 20*std::log10 (std::max (1e-10,peak*pre/drive));
const double over = sensed + (mode==4 ? 22 : 18);
const double x = over+reduction;
const double error = x>=knee ? slope*over-reduction/ratios[mode]
    : x<=-knee ? -reduction : slope*(x+knee)*(x+knee)/(4*knee)-reduction;
if (error>0) { reduction += attack*error; hold=peakHold; }
else if (hold>0) --hold;
else reduction += release*error;
```
-/

def slope (R : Rat) : Rat := 1 - 1/R

def error (R k x r : Rat) : Rat :=
  if x ≥ k then slope R * (x - r) - r/R
  else if x ≤ -k then -r
  else slope R * (x + k) * (x + k) / (4*k) - r

/-- The reduction the compressor is heading for. -/
def target (R k x : Rat) : Rat :=
  if x ≥ k then slope R * x
  else if x ≤ -k then 0
  else slope R * (x + k) * (x + k) / (4*k)

/-- The error is always the distance left to the target, so the feedback loop can't settle anywhere else. -/
theorem error_is_distance_to_target (R k x r : Rat) : error R k x r = target R k x - r := by
  unfold error target slope; grind

/-- Above the knee, once it settles, each dB over the threshold comes out as 1/ratio dB. -/
theorem settled_ratio (R k x r : Rat) (above : x ≥ k) (settled : error R k x r = 0) : x - r = x / R := by
  unfold error slope at settled; grind

/-- Below the knee, once it settles, nothing is turned down. -/
theorem settled_below (R k x r : Rat) (hk : 0 < k) (below : x ≤ -k) (settled : error R k x r = 0) : r = 0 := by
  unfold error at settled; grind

/-- The top of the soft knee meets the straight line with no jump. -/
theorem knee_meets_line (R k : Rat) : slope R * (k + k) * (k + k) / (4*k) = slope R * k := by
  grind

/-- The bottom of the soft knee meets "no reduction" with no jump. -/
theorem knee_meets_zero (R k : Rat) : slope R * (-k + k) * (-k + k) / (4*k) = 0 := by
  grind

/-- One attack or release step closes exactly that fraction of the gap, so a step between 0 and 1 never overshoots. -/
theorem step_closes_gap (R k x r a : Rat) :
    target R k x - (r + a * error R k x r) = (1 - a) * (target R k x - r) := by
  rw [error_is_distance_to_target]; grind
