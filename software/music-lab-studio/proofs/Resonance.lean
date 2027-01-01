/-!
# Filters and echoes that feed back

Feedback is where audio code can blow up. Each proof here tracks the energy stored in the filter's memory.

## Tape head bump

`s1` and `s2` are the two memories (`a.band` and `a.bass`), `x` is the signal and `g` sets the frequency.

Copied from src/TapeMachine.h:
```cpp
const double g = gain[speed], norm = 1/(1+g*(1+g));
```
```cpp
const double band = norm*(a.band+g*(signal-a.bass));
const double bass = a.bass+g*band;
a.band = 2*band-a.band;
a.bass = 2*bass-a.bass;
```
-/

theorem sq_nonneg (a : Rat) : 0 ≤ a*a := by
  rcases Rat.le_total (a := 0) (b := a) with h | h
  · exact Rat.mul_nonneg h h
  · have := Rat.mul_nonneg (show 0 ≤ -a by grind) (show 0 ≤ -a by grind); grind

def band (g s1 s2 x : Rat) : Rat := 1/(1 + g*(1 + g)) * (s1 + g*(x - s2))
def bass (g s1 s2 x : Rat) : Rat := s2 + g * band g s1 s2 x

theorem tape_denominator (g : Rat) (hg : 0 ≤ g) : 1 + g*(1 + g) ≠ 0 := by
  have := sq_nonneg g; grind

/-- The one-line shortcut really solves the filter's loop, where band depends on bass and bass depends on band. -/
theorem tape_solves_loop (g s1 s2 x : Rat) (hg : 0 ≤ g) :
    band g s1 s2 x = s1 + g * (x - band g s1 s2 x - bass g s1 s2 x) := by
  have := tape_denominator g hg
  unfold bass band; grind

/-- With silence going in, the stored energy never grows, at any frequency setting. The bump can't blow up. -/
theorem tape_energy_never_grows (g s1 s2 : Rat) (hg : 0 ≤ g) :
    (2 * band g s1 s2 0 - s1) * (2 * band g s1 s2 0 - s1) + (2 * bass g s1 s2 0 - s2) * (2 * bass g s1 s2 0 - s2)
      ≤ s1*s1 + s2*s2 := by
  have l := tape_solves_loop g s1 s2 0 hg
  have b : bass g s1 s2 0 = s2 + g * band g s1 s2 0 := rfl
  have p := Rat.mul_nonneg hg (sq_nonneg (band g s1 s2 0))
  generalize band g s1 s2 0 = u at *
  generalize bass g s1 s2 0 = v at *
  have e : (2*u - s1)*(2*u - s1) + (2*v - s2)*(2*v - s2) = s1*s1 + s2*s2 - 4*(g*(u*u)) := by grind
  grind

/-- At the bump's own frequency a steady tone passes at exactly full level. (`u`, `v` turn together at that frequency.) -/
theorem tape_peak_is_one (g u v : Rat) (hg : 0 ≤ g) :
    band g (u + g*v) (v - g*u) u = u ∧ bass g (u + g*v) (v - g*u) u = v := by
  have := tape_denominator g hg
  unfold bass band; grind

/-!
## Kaleido filter bank

`f` is `focus` (1/Q), and `g` sets the frequency of one band.

Copied from src/Kaleido.h:
```cpp
h = (x - (g + focus) * s[0] - s[1]) / (1 + g * (g + focus)), v = g * h + s[0], lowpass = g * v + s[1];
s[0] = g * h + v; s[1] = g * v + lowpass;
```
-/

def bankH (g f s0 s1 x : Rat) : Rat := (x - (g + f)*s0 - s1) / (1 + g*(g + f))

theorem bank_denominator (g f : Rat) (hg : 0 ≤ g) (hf : 0 ≤ f) : 1 + g*(g + f) ≠ 0 := by
  have := sq_nonneg g; have := Rat.mul_nonneg hg hf; grind

/-- With silence going in, the energy in each band never grows, for any frequency and focus. -/
theorem bank_energy_never_grows (g f s0 s1 h v low : Rat) (hg : 0 ≤ g) (hf : 0 ≤ f)
    (eh : h = bankH g f s0 s1 0) (ev : v = g*h + s0) (el : low = g*v + s1) :
    (g*h + v)*(g*h + v) + (g*v + low)*(g*v + low) ≤ s0*s0 + s1*s1 := by
  have n := bank_denominator g f hg hf
  have l : h = 0 - f*v - low := by subst ev el eh; unfold bankH; grind
  have p := Rat.mul_nonneg (Rat.mul_nonneg hg hf) (sq_nonneg v)
  have e : (g*h + v)*(g*h + v) + (g*v + low)*(g*v + low) = s0*s0 + s1*s1 - 4*(g*f*(v*v)) := by
    have a : s0 = v - g*h := by grind
    have b : s1 = low - g*v := by grind
    subst a b; subst l; grind
  grind

/-!
## Kaleido phaser

Copied from src/Kaleido.h:
```cpp
to = (w - 1) / (w + 1);
```
```cpp
for (auto& z : all[ch]) { const double x = sweep[ch] * y + z; z = y - sweep[ch] * x; y = x; }
```
-/

/-- The sweep setting always lands strictly between -1 and 1, which each phaser stage needs to be stable. -/
theorem phaser_setting_in_range (w : Rat) (hw : 0 < w) : -1 < (w - 1)/(w + 1) ∧ (w - 1)/(w + 1) < 1 := by
  have i : 0 < (w + 1)⁻¹ := Rat.inv_pos.mpr (by grind)
  have p := Rat.mul_pos hw i
  have e : (w - 1)/(w + 1) = 1 - 2*(w + 1)⁻¹ := by grind
  have e' : (w - 1)/(w + 1) = 2*(w*(w + 1)⁻¹) - 1 := by grind
  grind

/-- A phaser stage only shifts timing. Energy in equals energy out plus what its memory holds, so it never boosts. -/
theorem phaser_keeps_energy (a y z : Rat) :
    (1 - a*a) * ((a*y + z)*(a*y + z)) + (y - a*(a*y + z))*(y - a*(a*y + z)) = (1 - a*a) * (y*y) + z*z := by
  grind

/-!
## Kaleido reverb

The smearing stages use 0.6. The eight echo lines are then mixed by three rounds of add and subtract.

Copied from src/Kaleido.h:
```cpp
into = x - .6 * y; smear[i].write (into); x = y + .6 * into;
```
```cpp
for (int step = 1; step < 8; step *= 2) for (int i = 0; i < 8; ++i) if ((i & step) == 0) { const double a = out[i], b = out[i + step]; out[i] = a + b; out[i + step] = a - b; }
for (int i = 0; i < 8; ++i) tank[i].write (out[i] * .70710678118654752 * .5 + ((i & 2) != 0 ? -x : x));
```
-/

/-- A smearing stage spreads a sound out in time but keeps its energy. -/
theorem smear_keeps_energy (x y : Rat) :
    let into := x - 6/10*y
    let out := y + 6/10*into
    out*out + (1 - 6/10*(6/10)) * (into*into) = x*x + (1 - 6/10*(6/10)) * (y*y) := by
  grind

structure Eight where
  (a b c d e f g h : Rat)

def Eight.energy (v : Eight) : Rat :=
  v.a*v.a + v.b*v.b + v.c*v.c + v.d*v.d + v.e*v.e + v.f*v.f + v.g*v.g + v.h*v.h
def round1 (v : Eight) : Eight := ⟨v.a+v.b, v.a-v.b, v.c+v.d, v.c-v.d, v.e+v.f, v.e-v.f, v.g+v.h, v.g-v.h⟩
def round2 (v : Eight) : Eight := ⟨v.a+v.c, v.b+v.d, v.a-v.c, v.b-v.d, v.e+v.g, v.f+v.h, v.e-v.g, v.f-v.h⟩
def round4 (v : Eight) : Eight := ⟨v.a+v.e, v.b+v.f, v.c+v.g, v.d+v.h, v.a-v.e, v.b-v.f, v.c-v.g, v.d-v.h⟩

theorem round1_doubles (v : Eight) : (round1 v).energy = 2 * v.energy := by
  simp only [round1, Eight.energy]; grind
theorem round2_doubles (v : Eight) : (round2 v).energy = 2 * v.energy := by
  simp only [round2, Eight.energy]; grind
theorem round4_doubles (v : Eight) : (round4 v).energy = 2 * v.energy := by
  simp only [round4, Eight.energy]; grind

/-- Mixing the eight echoes and scaling by √½ × ½ keeps their total energy exactly, so mixing alone never builds up.
    (`q` is √½: all we use is that its square is one half.) -/
theorem reverb_mix_keeps_energy (v : Eight) (q : Rat) (hq : q*q = 1/2) :
    (q * (1/2))*(q * (1/2)) * (round4 (round2 (round1 v))).energy = v.energy := by
  rw [round4_doubles, round2_doubles, round1_doubles]; grind
