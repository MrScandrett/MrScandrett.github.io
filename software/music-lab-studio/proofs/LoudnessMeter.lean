/-!
# Loudness meter filters

Both K-weighting filters share one denominator. `c` stands for k/q.
A two-pole filter is stable when 1 + a1 + a2 > 0, 1 - a1 + a2 > 0 and a2 < 1.

Copied from src/MixMeter.h:
```cpp
double d=1+k/q+k*k;
shelf[0]=shelf[1]={(h+b*k/q+k*k)/d,2*(k*k-h)/d,(h-b*k/q+k*k)/d,2*(k*k-1)/d,(1-k/q+k*k)/d};
```
```cpp
d=1+k/q+k*k;
high[0]=high[1]={1,-2,1,2*(k*k-1)/d,(1-k/q+k*k)/d};
```
```cpp
const double y=x*b0+z1;
z1=x*b1-y*a1+z2; z2=x*b2-y*a2;
```
-/

def d (k c : Rat) : Rat := 1 + c + k*k
def a1 (k c : Rat) : Rat := 2*(k*k - 1) / d k c
def a2 (k c : Rat) : Rat := (1 - c + k*k) / d k c
def b0 (h b k c : Rat) : Rat := (h + b*c + k*k) / d k c
def b1 (h k c : Rat) : Rat := 2*(k*k - h) / d k c
def b2 (h b k c : Rat) : Rat := (h - b*c + k*k) / d k c

theorem d_pos (k c : Rat) (hk : 0 < k) (hc : 0 < c) : 0 < d k c := by
  have := Rat.mul_pos hk hk
  unfold d; grind

/-- Both filters are stable for every positive k and q, so the meter can't run away. -/
theorem stable (k c : Rat) (hk : 0 < k) (hc : 0 < c) :
    0 < 1 + a1 k c + a2 k c ∧ 0 < 1 - a1 k c + a2 k c ∧ a2 k c < 1 := by
  have p := d_pos k c hk hc
  have i : 0 < (d k c)⁻¹ := Rat.inv_pos.mpr p
  have kk := Rat.mul_pos hk hk
  have e1 : 1 + a1 k c + a2 k c = 4*(k*k) * (d k c)⁻¹ := by unfold a1 a2; unfold d at *; grind
  have e2 : 1 - a1 k c + a2 k c = 4 * (d k c)⁻¹ := by unfold a1 a2; unfold d at *; grind
  have e3 : 1 - a2 k c = 2*c * (d k c)⁻¹ := by unfold a2; unfold d at *; grind
  have q1 : 0 < 4*(k*k) * (d k c)⁻¹ := Rat.mul_pos (by grind) i
  have q2 : 0 < 4 * (d k c)⁻¹ := Rat.mul_pos (by grind) i
  have q3 : 0 < 2*c * (d k c)⁻¹ := Rat.mul_pos (by grind) i
  grind

/-- The shelf leaves the lowest frequencies alone: its gain at 0 Hz is exactly 1. -/
theorem shelf_gain_at_zero (h b k c : Rat) (hk : 0 < k) (hc : 0 < c) :
    (b0 h b k c + b1 h k c + b2 h b k c) / (1 + a1 k c + a2 k c) = 1 := by
  have p := d_pos k c hk hc
  have s := (stable k c hk hc).1
  have e : b0 h b k c + b1 h k c + b2 h b k c = 1 + a1 k c + a2 k c := by
    unfold b0 b1 b2 a1 a2; unfold d at *; grind
  rw [e]; grind

/-- The shelf lifts the very top by exactly its set gain h. -/
theorem shelf_gain_at_top (h b k c : Rat) (hk : 0 < k) (hc : 0 < c) :
    (b0 h b k c - b1 h k c + b2 h b k c) / (1 - a1 k c + a2 k c) = h := by
  have p := d_pos k c hk hc
  have s := (stable k c hk hc).2.1
  have e : b0 h b k c - b1 h k c + b2 h b k c = h * (1 - a1 k c + a2 k c) := by
    unfold b0 b1 b2 a1 a2; unfold d at *; grind
  rw [e]; grind

/-- The high-pass removes a constant offset completely: its gain at 0 Hz is 0. -/
theorem highpass_blocks_dc (k c : Rat) : (1 + (-2) + 1) / (1 + a1 k c + a2 k c) = 0 := by
  grind
