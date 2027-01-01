/-!
# Curves, interpolation and needles

## Hard clip with averaging

The anti-aliased clipper averages the clip over the path from one sample to the next, using its integral.

Copied from src/AnalogCurve.h:
```cpp
const double a = std::abs (x);
return a < 1 ? .5*x*x : a-.5;
```
```cpp
const double average = std::abs (delta) < 1.e-6 ? curve (.5*(x+last)+bias)
    : (integral (x+bias)-integral (last+bias))/delta;
```
-/

def area (x : Rat) : Rat := if -1 < x ∧ x < 1 then 1/2*x*x else if 0 ≤ x then x - 1/2 else -x - 1/2

/-- Between -1 and 1, where nothing clips, the average is just the midpoint. It matches the fallback for tiny steps. -/
theorem average_unclipped (x y : Rat) (hx : -1 < x ∧ x < 1) (hy : -1 < y ∧ y < 1) (hne : x ≠ y) :
    (area x - area y)/(x - y) = 1/2*(x + y) := by
  have n : x - y ≠ 0 := by grind
  have e : area x - area y = 1/2*(x + y)*(x - y) := by simp only [area, hx, hy, and_self, ite_true]; grind
  rw [e]; grind

/-- Past full scale the average is exactly 1. -/
theorem average_clipped (x y : Rat) (hx : 1 ≤ x) (hy : 1 ≤ y) (hne : x ≠ y) :
    (area x - area y)/(x - y) = 1 := by
  have : x - y ≠ 0 := by grind
  unfold area; grind

theorem area_changes_slowly (x y : Rat) (h : y ≤ x) :
    area x - area y ≤ x - y ∧ -(x - y) ≤ area x - area y := by
  have inside : ∀ u : Rat, -1 < u → u < 1 →
      0 ≤ (1 - u)*(1 - u) ∧ 0 ≤ (1 + u)*(1 + u) ∧ 0 ≤ (1 - u)*(1 + u) := fun u a b =>
    ⟨Rat.mul_nonneg (by grind) (by grind), Rat.mul_nonneg (by grind) (by grind),
      Rat.mul_nonneg (by grind) (by grind)⟩
  have p : -1 < y → x < 1 → 0 ≤ (x - y)*(2 - x - y) := fun a b => Rat.mul_nonneg (by grind) (by grind)
  have q : -1 < y → x < 1 → 0 ≤ (x - y)*(2 + x + y) := fun a b => Rat.mul_nonneg (by grind) (by grind)
  have ix := inside x
  have iy := inside y
  by_cases x1 : -1 < x <;> by_cases x2 : x < 1 <;> by_cases y1 : -1 < y <;> by_cases y2 : y < 1 <;>
    simp only [area, x1, x2, y1, y2, and_true, and_false, true_and, false_and, ite_true, ite_false] <;> grind

/-- The averaged clipper never puts out more than full scale, whatever goes in. -/
theorem average_never_over (x y : Rat) (hne : x ≠ y) :
    -1 ≤ (area x - area y)/(x - y) ∧ (area x - area y)/(x - y) ≤ 1 := by
  have main : ∀ u v : Rat, v < u → -1 ≤ (area u - area v)/(u - v) ∧ (area u - area v)/(u - v) ≤ 1 := by
    intro u v h
    have i : 0 < (u - v)⁻¹ := Rat.inv_pos.mpr (by grind)
    have s := area_changes_slowly u v (by grind)
    have a := Rat.mul_nonneg (show 0 ≤ (u - v) - (area u - area v) by grind) (Rat.le_of_lt i)
    have b := Rat.mul_nonneg (show 0 ≤ (u - v) + (area u - area v) by grind) (Rat.le_of_lt i)
    have n : u - v ≠ 0 := by grind
    generalize area u - area v = D at *
    have e : ((u - v) - D)*(u - v)⁻¹ = 1 - D/(u - v) := by grind
    have e' : ((u - v) + D)*(u - v)⁻¹ = 1 + D/(u - v) := by grind
    grind
  by_cases h : y < x
  · exact main x y h
  · have := main y x (by grind)
    have e : (area x - area y)/(x - y) = (area y - area x)/(y - x) := by
      have : x - y ≠ 0 := by grind
      have : y - x ≠ 0 := by grind
      generalize area x = A at *; generalize area y = B at *; grind
    rw [e]; exact this

/-!
## Reading between samples

Kaleido reads its delay lines with a curve through four neighbors `a b c e`.

Copied from src/Kaleido.h:
```cpp
const double c1 = .5 * (c - a), c2 = a - 2.5 * b + 2 * c - .5 * e, c3 = .5 * (e - a) + 1.5 * (b - c);
return ((c3 * t + c2) * t + c1) * t + b;
```
-/

def readAt (a b c e t : Rat) : Rat :=
  let c1 := 1/2*(c - a)
  let c2 := a - 5/2*b + 2*c - 1/2*e
  let c3 := 1/2*(e - a) + 3/2*(b - c)
  ((c3*t + c2)*t + c1)*t + b

/-- The curve goes exactly through the samples on both sides. -/
theorem read_hits_samples (a b c e : Rat) : readAt a b c e 0 = b ∧ readAt a b c e 1 = c := by
  unfold readAt; grind

/-- If the samples lie on a line or a parabola, the curve follows it exactly at every point between them. -/
theorem read_follows_parabola (p q r t : Rat) :
    readAt (p - q + r) p (p + q + r) (p + 2*q + 4*r) t = p + q*t + r*(t*t) := by
  unfold readAt; grind

/-!
## Oversampling

`S` is the sum of the raw filter weights before they are scaled.

Copied from src/FilteredDrive.h:
```cpp
for (float& w : weights) w *= float (.25/total);
```
```cpp
result += weights[j]*(h.at (j) + h.at (M-1-j));
```
```cpp
out[2*i+1] = 2*dot (up);
```
```cpp
out[i] = .5f*even.at (M/2) + dot (odd);
```
```cpp
static int latency (int f) { return f == 8 ? 82 : f == 4 ? 76 : f == 2 ? 64 : 0; }
```
```cpp
Stage<64> a;
Stage<24> b, c;
```
-/

/-- Going up and coming back down both keep a steady level exactly the same. -/
theorem oversampling_keeps_level (S x : Rat) (hS : S ≠ 0) :
    2*(S*((1/4)/S)*(x + x)) = x ∧ 1/2*x + S*((1/4)/S)*(x + x) = x := by
  grind

/-- The listed delays match the filters: each later stage runs twice as fast, so its delay counts for half as much. -/
theorem latency_adds_up : 64 + 24/2 = 76 ∧ 64 + 24/2 + 24/4 = 82 := by decide

/-!
## VU needle

`e1` and `e2` stand for the two `decay` values. Decays multiply when times add, and that is all we use.

Copied from src/MeterMotion.h:
```cpp
const double delta=value-goal, rate=velocity+w*delta;
value=goal+(delta+rate*t)*decay;
velocity=(velocity-rate*w*t)*decay;
```
-/

def needleValue (goal w x v t e : Rat) : Rat := goal + ((x - goal) + (v + w*(x - goal))*t)*e
def needleVelocity (goal w x v t e : Rat) : Rat := (v - (v + w*(x - goal))*w*t)*e

/-- While the level holds still, two short frames move the needle exactly as far as one long frame, so screen speed doesn't matter. -/
theorem needle_ignores_frame_rate (goal w x v t1 t2 e1 e2 : Rat) :
    needleValue goal w (needleValue goal w x v t1 e1) (needleVelocity goal w x v t1 e1) t2 e2
      = needleValue goal w x v (t1 + t2) (e1*e2) ∧
    needleVelocity goal w (needleValue goal w x v t1 e1) (needleVelocity goal w x v t1 e1) t2 e2
      = needleVelocity goal w x v (t1 + t2) (e1*e2) := by
  unfold needleValue needleVelocity; grind

/-!
## Tube preamp supply sag

`p` is the peak level, `sag` is at most 0.5 and `supply` is the smoothed load.

Copied from src/TubePre.h:
```cpp
static constexpr double low[] { 0,-10,-10,-24,0,-100,0,0,30,0,0 }, high[] { 24,10,10,6,1,100,100,100,600,100,2 };
```
```cpp
target[sag] = s.value[sag]*.005;
```
```cpp
const double load = peak/(1+peak);
```
```cpp
const double rail = 1-gain[sag]*supply;
```
-/

/-- However loud the input is, the load stays from 0 up to (but never reaching) 1. -/
theorem load_in_range (p : Rat) (hp : 0 ≤ p) : 0 ≤ p/(1 + p) ∧ p/(1 + p) < 1 := by
  have i : 0 < (1 + p)⁻¹ := Rat.inv_pos.mpr (by grind)
  have q := Rat.mul_nonneg hp (Rat.le_of_lt i)
  have e : p/(1 + p) = 1 - (1 + p)⁻¹ := by grind
  have e' : p/(1 + p) = p*(1 + p)⁻¹ := by grind
  grind

/-- At full sag the supply still keeps at least half its voltage, so dividing by it is always safe. -/
theorem supply_never_collapses (sag supply : Rat) (h0 : 0 ≤ sag) (h1 : sag ≤ 100*(5/1000))
    (s1 : supply ≤ 1) : 1/2 ≤ 1 - sag*supply := by
  have := Rat.mul_nonneg h0 (show 0 ≤ 1 - supply by grind)
  grind
