/-!
# Mixing and smoothing

One formula, `a + t*(b-a)`, does two jobs all over the app: blending two sounds, and gliding a control to
its new value a little each sample.

Copied from src/Fet76.h:
```cpp
return float (dry + mix*(y-dry));
```
```cpp
drive += smooth*(input-drive);
```
Copied from src/ConsoleSum.h:
```cpp
(c ? r : l)[i] = float (x[c]+gain[4]*(wet-x[c]));
```
```cpp
gain[j] = fresh ? target[j] : gain[j]+smoothing*(target[j]-gain[j]);
```
Copied from src/TapeMachine.h:
```cpp
sample = float(sample+gain[mix]*(wet-sample));
```
```cpp
const double tape = x+(delay-whole)*(read(whole+1)-x);
```
Copied from src/TubePre.h:
```cpp
static double lp (double x, double& state, double a) { return state += a * (x-state); }
```
```cpp
return old + blend*(y-old);
```
Copied from src/GuitarAmp.h:
```cpp
x[n] += (float) s.wet * (master*y-x[n]);
```
Copied from src/Pedalboard.h:
```cpp
x += mix[(size_t)id]*(y-x);
```
-/

def mix (a b t : Rat) : Rat := a + t*(b - a)

/-- Mix at 0 is the untouched dry sound. -/
theorem mix_dry (a b : Rat) : mix a b 0 = a := by unfold mix; grind

/-- Mix at 1 is only the processed sound. -/
theorem mix_wet (a b : Rat) : mix a b 1 = b := by unfold mix; grind

/-- Any mix from 0 to 1 stays between the two sounds, so blending never adds a peak. -/
theorem mix_stays_between (a b t : Rat) (h0 : 0 ≤ t) (h1 : t ≤ 1) :
    min a b ≤ mix a b t ∧ mix a b t ≤ max a b := by
  unfold mix
  rcases Rat.le_total (a := a) (b := b) with h | h
  · have p := Rat.mul_nonneg h0 (show 0 ≤ b - a by grind)
    have q := Rat.mul_nonneg (show 0 ≤ 1 - t by grind) (show 0 ≤ b - a by grind)
    grind
  · have p := Rat.mul_nonneg h0 (show 0 ≤ a - b by grind)
    have q := Rat.mul_nonneg (show 0 ≤ 1 - t by grind) (show 0 ≤ a - b by grind)
    grind

/-- A control after `n` samples of gliding. -/
def glide (start goal t : Rat) : Nat → Rat
  | 0 => start
  | n + 1 => mix (glide start goal t n) goal t

/-- After n samples the distance left is the first distance times (1-t)^n: a smooth glide that never overshoots. -/
theorem glide_distance (start goal t : Rat) (n : Nat) :
    goal - glide start goal t n = (1 - t)^n * (goal - start) := by
  induction n with
  | zero => simp [glide]
  | succ n ih => 
    have : goal - glide start goal t (n+1) = (1 - t) * (goal - glide start goal t n) := by
      simp only [glide, mix]; grind
    rw [this, ih, Rat.pow_succ]; grind

/-!
## Fades

Copied from src/Kaleido.h:
```cpp
const double w = (double) fade / length, s = w * w * (3 - 2 * w);
```
Copied from src/MidiCurves.h:
```cpp
if (shape == smooth) f = f * f * (3 - 2 * f);
```
-/

def smooth (w : Rat) : Rat := w * w * (3 - 2*w)

/-- The smooth fade starts at exactly 0 and ends at exactly 1. -/
theorem fade_ends : smooth 0 = 0 ∧ smooth 1 = 1 := by unfold smooth; grind

/-- Fading out and fading in always add up to 1, so a crossfade has no dip for matching sounds. -/
theorem fade_pair_adds_to_one (w : Rat) : smooth w + smooth (1 - w) = 1 := by unfold smooth; grind

/-- The fade never goes backwards. -/
theorem fade_only_rises (u v : Rat) (h0 : 0 ≤ u) (h : u ≤ v) (h1 : v ≤ 1) : smooth u ≤ smooth v := by
  have e : smooth v - smooth u
      = (v - u) * (3*(u*(1 - u)) + 3*(v*(1 - v)) + (v - u)*(v - u)) := by unfold smooth; grind
  have a := Rat.mul_nonneg h0 (show 0 ≤ 1 - u by grind)
  have b := Rat.mul_nonneg (show 0 ≤ v by grind) (show 0 ≤ 1 - v by grind)
  have c := Rat.mul_nonneg (show 0 ≤ v - u by grind) (show 0 ≤ v - u by grind)
  have := Rat.mul_nonneg (show 0 ≤ v - u by grind)
    (show 0 ≤ 3*(u*(1 - u)) + 3*(v*(1 - v)) + (v - u)*(v - u) by grind)
  grind

/-!
## Mono button and stereo width

Copied from src/MonitorOut.h:
```cpp
m=fold.getNextValue()*.5f;
```
```cpp
float left=l+m*(r-l),right=r+m*(l-r);
```
```cpp
if(data[active])data[active][i]=a*left;
if(active+1<channels && data[active+1])data[active+1][i]=a*right;
```
Here `l` and `r` come after Control Room's solo, polarity and swap. Monitoring Correction and Listening Environments
run between the two steps when they are on; these proofs are about the mono switch with both off.

Copied from src/Kaleido.h:
```cpp
const double near = .5 + .5 * wide, far = .5 - .5 * wide; wl = a * near + b * far; wr = a * far + b * near;
```
-/

def foldL (l r m a : Rat) : Rat := a * (l + m*(r - l))
def foldR (l r m a : Rat) : Rat := a * (r + m*(l - r))

/-- With Mono fully on, both speakers play the same average of left and right. -/
theorem mono_is_average (l r a : Rat) :
    foldL l r (1/2) a = a * ((l + r)/2) ∧ foldR l r (1/2) a = a * ((l + r)/2) := by
  unfold foldL foldR; grind

/-- Part way through the switch, left plus right never changes, so the level of centered sounds doesn't jump. -/
theorem mono_keeps_sum (l r m a : Rat) : foldL l r m a + foldR l r m a = a * (l + r) := by
  unfold foldL foldR; grind

/-- Kaleido's width control changes only the sides: left plus right stays the same at every setting. -/
theorem width_keeps_sum (a b wide : Rat) :
    (a * (1/2 + 1/2*wide) + b * (1/2 - 1/2*wide)) + (a * (1/2 - 1/2*wide) + b * (1/2 + 1/2*wide)) = a + b := by
  grind
