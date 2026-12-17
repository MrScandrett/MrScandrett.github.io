/**
 * origami.js · Mr. Scandrett's ClassroomOS
 * Interactive Folding Workbench, Huzita Axioms Inspector,
 * Maekawa-Kawasaki Vertex Analyzer, and Miura-ori Space Array Simulator.
 */

(function () {
  'use strict';

  /* ══════════════════════════════════════════════════════════════════
     1. LIBRARY OF CREATIONS (INTERACTIVE FOLDING WORKBENCH)
     ══════════════════════════════════════════════════════════════════ */

  const MODELS = {
    bookmark: {
      id: 'bookmark', name: 'Corner Bookmark', tag: 'First Fold · 4 Steps', difficulty: 'Beginner', base: 'Triangle',
      steps: [
        {title:'Match opposite corners', desc:'Place a square colored side down. Bring the bottom corner to the top corner to form a triangle. The long folded edge should face you.', proTip:'Match the corners before pressing the crease.', math:'A diagonal splits a square into two congruent right triangles.', svg:'<polygon points="60,290 340,290 200,150" fill="#fef3c7" stroke="#92400e" stroke-width="3"/>'},
        {title:'Mark the middle', desc:'Bring the right corner to the top point and crease. Unfold. Repeat with the left corner and unfold. Keep the triangle’s long edge facing you.', proTip:'Both tips meet the same top point.', math:'The creases divide the triangle into smaller matching regions.', svg:'<polygon points="60,290 340,290 200,150" fill="#fef3c7" stroke="#92400e" stroke-width="3"/><path d="M130 220L200 290L270 220" fill="none" stroke="#2563eb" stroke-width="3" stroke-dasharray="8 5"/>'},
        {title:'Make a pocket', desc:'Take only the top layer at the top point. Fold it down to the midpoint of the long bottom edge. Leave the back layer standing up.', proTip:'Separate the two layers with a fingertip first.', math:'The midpoint divides an edge into two equal lengths.', svg:'<polygon points="60,290 340,290 200,150" fill="#fef3c7" stroke="#92400e" stroke-width="3"/><polygon points="130,220 270,220 200,290" fill="#fde68a" stroke="#92400e" stroke-width="2"/>'},
        {title:'Tuck both corners inside', desc:'Bring the right corner back up to the top point. Fold its tip down inside the pocket. Repeat with the left corner. Slip the pocket over a page corner.', proTip:'If the tip catches, open the pocket gently rather than pushing harder.', math:'The tucked layers hold the shape through geometry and friction, without glue.', svg:'<polygon points="200,150 270,220 200,290 130,220" fill="#fde68a" stroke="#92400e" stroke-width="3"/><path d="M130 220H270" stroke="#92400e" stroke-width="2"/><text x="200" y="330" text-anchor="middle" fill="#92400e" font-size="16">Pocket for a page corner</text>'}
      ]
    },
    crane: {
      id: 'crane',
      name: 'Japanese Crane (Orizuru)',
      tag: 'Classic · Bird Base · 16 Steps',
      difficulty: 'Intermediate',
      base: 'Bird Base',
      mathNote: 'The Crane uses 22.5° and 45° angle bisectors derived from Axiom 3, creating bilateral symmetry and equal-mass wings.',
      steps: [
        {
          title: 'Start with a Square Sheet',
          desc: 'Place your square paper flat on the table, colored side facing down if using single-sided kami paper.',
          proTip: 'Ensure your starting square has true 90° right angles; precision in the first step guarantees sharp wings later.',
          math: 'A square has 4-fold rotational symmetry and reflectional symmetry across 4 axes (dihedrals D4).',
          svg: `<rect x="60" y="30" width="280" height="280" fill="#fef2f2" stroke="#dc2626" stroke-width="2.5"/>
                <text x="200" y="175" font-family="sans-serif" font-size="14" fill="#991b1b" font-weight="700" text-anchor="middle">White/Reverse Side Up</text>`
        },
        {
          title: 'Diagonal Valley Fold',
          desc: 'Fold the bottom-left corner diagonally up to meet the top-right corner, crease firmly, then unfold.',
          proTip: 'Crease with your thumbnail or bone folder from the center outward.',
          math: 'Axiom 1 & 2: Folding opposite vertices constructs a 45° reflection axis bisecting the two right angles.',
          svg: `<rect x="60" y="30" width="280" height="280" fill="#fef2f2" stroke="#cbd5e1" stroke-width="2"/>
                <line x1="60" y1="30" x2="340" y2="310" stroke="#2563eb" stroke-width="3" stroke-dasharray="8 5"/>
                <path d="M 95 275 Q 160 140 305 65" fill="none" stroke="#2563eb" stroke-width="2.5" marker-end="url(#yrArrow)"/>`
        },
        {
          title: 'Second Diagonal Crease',
          desc: 'Fold the top-left corner to the bottom-right corner, crease well, and unfold. You now have an X-crease.',
          proTip: 'Check that the two diagonal creases intersect precisely at the exact geometric center point.',
          math: 'The intersection of the two diagonals identifies the centroid (center of mass) of the square.',
          svg: `<rect x="60" y="30" width="280" height="280" fill="#fef2f2" stroke="#cbd5e1" stroke-width="2"/>
                <line x1="60" y1="30" x2="340" y2="310" stroke="#94a3b8" stroke-width="1.5"/>
                <line x1="60" y1="310" x2="340" y2="30" stroke="#2563eb" stroke-width="3" stroke-dasharray="8 5"/>
                <path d="M 95 65 Q 240 130 305 275" fill="none" stroke="#2563eb" stroke-width="2.5" marker-end="url(#yrArrow)"/>
                <circle cx="200" cy="170" r="5" fill="#dc2626"/>`
        },
        {
          title: 'Turn Over & Horizontal/Vertical Mountain Folds',
          desc: 'Flip the paper over. Fold horizontally in half, crease, unfold; then vertically in half, crease, unfold.',
          proTip: 'By making these folds on the opposite side, the diagonals naturally pop up as mountains while the medians stay valleys.',
          math: 'Count crease rays rather than whole lines: a line through the center contributes two rays. The final collapsed base must satisfy the local flat-fold rules.',
          svg: `<rect x="60" y="30" width="280" height="280" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
                <line x1="60" y1="170" x2="340" y2="170" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="10 3 2 3"/>
                <line x1="200" y1="30" x2="200" y2="310" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="10 3 2 3"/>
                <circle cx="200" cy="170" r="5" fill="#0f172a"/>`
        },
        {
          title: 'Collapse into the Preliminary (Square) Base',
          desc: 'Bring all four corners together at the bottom. The paper will naturally collapse along creases into a small diamond square.',
          proTip: 'Push the center vertex gently and let the four corners fall downward together.',
          math: 'The Preliminary Base reduces the original square area by 75% while preserving all 4 free corners at the open bottom.',
          svg: `<polygon points="200,40 330,170 200,300 70,170" fill="#fee2e2" stroke="#dc2626" stroke-width="2.5"/>
                <line x1="200" y1="40" x2="200" y2="300" stroke="#94a3b8" stroke-width="1.5"/>
                <text x="200" y="325" font-family="sans-serif" font-size="12" fill="#64748b" text-anchor="middle">Open corner at bottom</text>`
        },
        {
          title: 'Kite Folds on Front Flaps',
          desc: 'With the open end pointing toward you, fold the outer edges inward to meet the vertical centerline.',
          proTip: 'Do not overlap the edges across the centerline; leave a hairline gap of 0.5 mm so subsequent folds don’t bunch up.',
          math: 'This bisects 45° angles into 22.5° facets (Axiom 3 in action).',
          svg: `<polygon points="200,40 330,170 200,300 70,170" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
                <polygon points="200,40 200,300 135,170" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
                <polygon points="200,40 200,300 265,170" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
                <line x1="200" y1="40" x2="200" y2="300" stroke="#94a3b8" stroke-width="1.5"/>`
        },
        {
          title: 'Fold Top Triangle Down & Unfold All Three',
          desc: 'Fold the top triangular flap firmly down over the kite edges. Unfold the top triangle and the two side flaps.',
          proTip: 'Press this horizontal crease hard; it creates the hinge line for the critical petal fold in the next step.',
          math: 'Constructs the horizontal boundary line connecting the two side vertices.',
          svg: `<polygon points="200,40 330,170 200,300 70,170" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
                <line x1="135" y1="170" x2="265" y2="170" stroke="#2563eb" stroke-width="3" stroke-dasharray="8 5"/>
                <path d="M 200 50 Q 200 110 200 160" fill="none" stroke="#2563eb" stroke-width="2.5" marker-end="url(#yrArrow)"/>`
        },
        {
          title: 'The Petal Fold (Front Flap)',
          desc: 'Lift the bottom point of the top layer up, using the creases as guides. Flatten the sides inward into a tall diamond.',
          proTip: 'Gently persuade the paper along the creases already formed rather than forcing new folds.',
          math: 'The petal fold inverts mountain/valley creases, turning 2D flat paper into a long slender diamond rhomboid.',
          svg: `<polygon points="200,10 290,170 200,330 110,170" fill="#fee2e2" stroke="#dc2626" stroke-width="2.5"/>
                <line x1="200" y1="10" x2="200" y2="330" stroke="#94a3b8" stroke-width="1.5"/>
                <line x1="110" y1="170" x2="290" y2="170" stroke="#94a3b8" stroke-width="1"/>`
        },
        {
          title: 'Flip Over & Repeat Petal Fold (Bird Base Complete)',
          desc: 'Turn the model over. Repeat the kite folds and petal fold on the back layer. You now have the Bird Base with two split legs at the bottom.',
          proTip: 'Check the bottom: you should see two separate, movable narrow "legs" split right down the center.',
          math: 'The Bird Base has two split flaps for the neck and tail, and two top flaps for the wings.',
          svg: `<polygon points="200,10 290,170 200,330 110,170" fill="#fee2e2" stroke="#dc2626" stroke-width="2.5"/>
                <line x1="200" y1="170" x2="200" y2="330" stroke="#0f172a" stroke-width="2.5"/>
                <text x="200" y="348" font-family="sans-serif" font-size="12" fill="#dc2626" font-weight="700" text-anchor="middle">Split legs at bottom</text>`
        },
        {
          title: 'Narrow the Front Flaps',
          desc: 'Fold the outer edges of the lower legs inward toward the center line on both the left and right sides.',
          proTip: 'This thins the neck and tail so they look graceful and are easy to reverse-fold.',
          math: 'Successive angle bisections continue reducing flap width to create high aspect ratio limbs.',
          svg: `<polygon points="200,10 290,170 200,330 110,170" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
                <polygon points="200,10 200,330 155,170" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
                <polygon points="200,10 200,330 245,170" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
                <line x1="200" y1="170" x2="200" y2="330" stroke="#0f172a" stroke-width="2"/>`
        },
        {
          title: 'Narrow the Back Flaps',
          desc: 'Turn the model over and narrow the lower legs on the back side in the exact same way.',
          proTip: 'Ensure both legs have identical symmetrical widths.',
          math: 'Preserves the bilateral reflection plane perpendicular to the paper sheet.',
          svg: `<polygon points="200,20 250,170 200,330 150,170" fill="#fee2e2" stroke="#dc2626" stroke-width="2.5"/>
                <line x1="200" y1="170" x2="200" y2="330" stroke="#0f172a" stroke-width="2.5"/>`
        },
        {
          title: 'Inside Reverse Fold: The Neck',
          desc: 'Take one of the thin lower legs, crease it diagonally upward, open its layers, push the spine inward, and fold it upward inside the body.',
          proTip: 'An inside reverse fold inverts the mountain crease on the outer spine into a valley crease tucked inside.',
          math: 'Topological inversion: the outer edge becomes the inner spine.',
          svg: `<polygon points="200,40 260,160 200,280 140,160" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
                <polygon points="140,160 70,60 120,70 170,170" fill="#fca5a5" stroke="#dc2626" stroke-width="2"/>
                <polygon points="200,280 250,320 240,180" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>`
        },
        {
          title: 'Inside Reverse Fold: The Tail',
          desc: 'Repeat the inside reverse fold on the other thin leg, angling it outward on the opposite side to form the tail.',
          proTip: 'Position the tail at roughly the same angle as the neck for balanced aesthetic proportions.',
          math: 'Symmetric dual reverse folds complete the primary skeletal axis.',
          svg: `<polygon points="200,70 140,160 200,220 260,160" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
                <polygon points="140,160 70,60 110,65 160,160" fill="#fca5a5" stroke="#dc2626" stroke-width="2"/>
                <polygon points="260,160 330,60 290,65 240,160" fill="#fca5a5" stroke="#dc2626" stroke-width="2"/>`
        },
        {
          title: 'Inside Reverse Fold: The Head',
          desc: 'At the tip of the neck, reverse-fold the top point downward to form the beak and head.',
          proTip: 'A tiny pinch creates a sharp, expressive beak.',
          math: 'Fractal repetition: a miniature inside reverse fold applied to a sub-facet.',
          svg: `<polygon points="200,70 140,160 200,220 260,160" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
                <polygon points="140,160 75,70 110,65 160,160" fill="#fca5a5" stroke="#dc2626" stroke-width="2"/>
                <polygon points="75,70 55,90 70,95" fill="#ef4444" stroke="#b91c1c" stroke-width="2"/>
                <polygon points="260,160 330,60 290,65 240,160" fill="#fca5a5" stroke="#dc2626" stroke-width="2"/>`
        },
        {
          title: 'Fold Down the Wings',
          desc: 'Gently fold the large triangular front and back flaps downward at an angle to create the wings.',
          proTip: 'Fold them slightly curled outward for an aerodynamic silhouette.',
          math: 'Rotates the two wing planes out of the central sagittal plane into 3D space.',
          svg: `<polygon points="140,160 75,70 110,65 160,160" fill="#fca5a5" stroke="#dc2626" stroke-width="2"/>
                <polygon points="75,70 55,90 70,95" fill="#ef4444" stroke="#b91c1c" stroke-width="2"/>
                <polygon points="260,160 330,60 290,65 240,160" fill="#fca5a5" stroke="#dc2626" stroke-width="2"/>
                <polygon points="200,90 80,180 200,160" fill="#fee2e2" stroke="#dc2626" stroke-width="2.5"/>
                <polygon points="200,90 320,180 200,160" fill="#fee2e2" stroke="#dc2626" stroke-width="2.5"/>`
        },
        {
          title: 'Inflate & Complete Orizuru',
          desc: 'Hold the base of the neck and tail gently, and pull outward to blow air into the small hole at the bottom. The body puffs into a 3D volume!',
          proTip: 'Do not pull the tips of the wings directly; gently separate the body sides to lock the 3D volume.',
          math: 'The 3D inflation shifts the crease structure from flat-folded (2D) to a stable spatial polyhedron with internal tension.',
          svg: `<ellipse cx="200" cy="180" rx="45" ry="30" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
                <path d="M 155 180 L 80 80 L 105 85 L 170 170 Z" fill="#fca5a5" stroke="#dc2626" stroke-width="2"/>
                <path d="M 80 80 L 60 98 L 75 102 Z" fill="#ef4444" stroke="#b91c1c" stroke-width="1.5"/>
                <path d="M 245 180 L 320 80 L 295 85 L 230 170 Z" fill="#fca5a5" stroke="#dc2626" stroke-width="2"/>
                <path d="M 180 155 L 70 120 L 190 195 Z" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
                <path d="M 220 155 L 330 120 L 210 195 Z" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
                <text x="200" y="270" font-family="sans-serif" font-size="14" font-weight="800" fill="#16a34a" text-anchor="middle">★ Completed Crane!</text>`
        }
      ]
    },

    flappingBird: {
      id: 'flappingBird',
      name: 'Kinetic Flapping Bird',
      tag: 'Dynamic Action Model · 6 Steps',
      difficulty: 'Intermediate',
      base: 'Bird Base Variant',
      mathNote: 'Mechanical 4-bar linkage created purely out of folded paper. Pulling the tail rotates the wing hinge levers.',
      steps: [
        {
          title: 'Square Sheet to Preliminary Base',
          desc: 'Follow Steps 1–5 of the Crane to fold a standard preliminary square base.',
          proTip: 'A smooth preliminary base ensures fluid kinetic movement when flapped.',
          math: 'Mechanical linkages require clean hinge tolerances for smooth friction-free kinematics.',
          svg: `<polygon points="200,40 330,170 200,300 70,170" fill="#eff6ff" stroke="#2563eb" stroke-width="2.5"/>
                <line x1="200" y1="40" x2="200" y2="300" stroke="#94a3b8" stroke-width="1.5"/>`
        },
        {
          title: 'Petal Fold on Front and Back',
          desc: 'Form the complete Bird Base as in the Crane, but STOP before narrowing the legs.',
          proTip: 'The wings need wider paper layers than the crane to hold the mechanical hinge.',
          math: 'Preserves broad cross-sectional area to provide bending stiffness during actuation.',
          svg: `<polygon points="200,20 290,170 200,320 110,170" fill="#eff6ff" stroke="#2563eb" stroke-width="2.5"/>
                <line x1="200" y1="170" x2="200" y2="320" stroke="#0f172a" stroke-width="2.5"/>`
        },
        {
          title: 'Do NOT Narrow the Legs!',
          desc: 'Keep the two bottom legs wide. This is what differentiates the Flapping Bird from the Orizuru.',
          proTip: 'Leaving the flaps wide gives the bird its internal pulling mechanism.',
          math: 'The wide paper flaps act as rigid levers connected by flexible paper creases.',
          svg: `<polygon points="200,20 290,170 200,320 110,170" fill="#eff6ff" stroke="#2563eb" stroke-width="2.5"/>
                <circle cx="155" cy="245" r="8" fill="none" stroke="#2563eb" stroke-width="2"/>
                <circle cx="245" cy="245" r="8" fill="none" stroke="#2563eb" stroke-width="2"/>`
        },
        {
          title: 'Inside Reverse Fold Neck and Tail Higher',
          desc: 'Inside-reverse fold both bottom legs outward and upward at a higher 60° angle.',
          proTip: 'Fold them slightly higher than a traditional crane so the tail has longer travel.',
          math: 'Increases mechanical advantage: longer moment arm around the wing fulcrum.',
          svg: `<polygon points="200,70 130,170 200,240 270,170" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/>
                <polygon points="130,170 60,70 100,75 160,170" fill="#bfdbfe" stroke="#2563eb" stroke-width="2"/>
                <polygon points="270,170 340,70 300,75 240,170" fill="#bfdbfe" stroke="#2563eb" stroke-width="2"/>`
        },
        {
          title: 'Inside Reverse Fold the Head',
          desc: 'Fold the tip of the left flap downward to create the bird’s head.',
          proTip: 'Make the head distinct so you remember which side to hold when flapping.',
          math: 'Identifies the fixed stator vs the moving actuator.',
          svg: `<polygon points="130,170 60,70 100,75 160,170" fill="#bfdbfe" stroke="#2563eb" stroke-width="2"/>
                <polygon points="60,70 40,88 55,92" fill="#1d4ed8" stroke="#1e40af" stroke-width="1.5"/>
                <polygon points="270,170 340,70 300,75 240,170" fill="#bfdbfe" stroke="#2563eb" stroke-width="2"/>`
        },
        {
          title: 'Fold Wings Straight Down, Then Flap!',
          desc: 'Fold both wings straight down. Hold the chest firmly with one hand below the neck, and pull the tail gently with the other. The wings flap up and down!',
          proTip: 'Pull smoothly horizontally, not down; watch the wing levers pivot on the internal hinges.',
          math: 'Demonstrates kinematics: linear tension in the tail translates into angular rotation of the wings.',
          svg: `<ellipse cx="200" cy="180" rx="40" ry="25" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/>
                <path d="M 160 180 L 80 85 L 105 90 L 180 170 Z" fill="#bfdbfe" stroke="#2563eb" stroke-width="2"/>
                <path d="M 80 85 L 60 100 L 75 105 Z" fill="#1d4ed8" stroke="#1e40af" stroke-width="1.5"/>
                <path d="M 240 180 L 320 85 L 295 90 L 220 170 Z" fill="#bfdbfe" stroke="#2563eb" stroke-width="2"/>
                <path d="M 180 160 L 90 220 L 195 190 Z" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/>
                <path d="M 220 160 L 310 220 L 205 190 Z" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/>
                <text x="200" y="270" font-family="sans-serif" font-size="14" font-weight="800" fill="#2563eb" text-anchor="middle">Pull Tail to Flap! ↷</text>`
        }
      ]
    },

    frog: {
      id: 'frog',
      name: 'Jumping Frog',
      tag: 'Action Origami · Elasticity · 7 Steps',
      difficulty: 'Easy–Medium',
      base: 'Waterbomb Half-Base',
      mathNote: 'The frog stores mechanical strain energy in a folded accordion spring pleat. Releasing the finger transfers elastic potential energy into kinetic vertical leap.',
      steps: [
        {
          title: 'Start with Rectangle (or 2:1 Half Square)',
          desc: 'Start with an index card or a rectangular half of an origami square sheet.',
          proTip: 'Thicker paper or cardstock produces a significantly higher jump due to higher spring constant k.',
          math: 'Hooke’s law: F = -kx. Paper fiber flexural stiffness determines spring energy U = 1/2 k x².',
          svg: `<rect x="100" y="40" width="200" height="280" fill="#f0fdf4" stroke="#16a34a" stroke-width="2.5"/>`
        },
        {
          title: 'Diagonal Creases at the Top Half',
          desc: 'Fold the top-right corner to the left edge, unfold; then top-left corner to right edge, unfold.',
          proTip: 'Creates an X-crease centered on the top square region.',
          math: 'Partitions the rectangle into a square upper control zone and a rectangular lower base.',
          svg: `<rect x="100" y="40" width="200" height="280" fill="#f0fdf4" stroke="#cbd5e1" stroke-width="2"/>
                <line x1="100" y1="40" x2="300" y2="240" stroke="#16a34a" stroke-width="2" stroke-dasharray="6 4"/>
                <line x1="300" y1="40" x2="100" y2="240" stroke="#16a34a" stroke-width="2" stroke-dasharray="6 4"/>`
        },
        {
          title: 'Collapse into Waterbomb Base at Top',
          desc: 'Push the sides of the top square inward while folding the top down into a triangle.',
          proTip: 'Pinch the center point and the two outer edges will tuck inward automatically.',
          math: 'Standard degree-4 flat-foldable vertex satisfying Maekawa (3M, 1V) and Kawasaki (90°+90° = 180°).',
          svg: `<polygon points="200,40 300,140 100,140" fill="#dcfce7" stroke="#16a34a" stroke-width="2.5"/>
                <rect x="100" y="140" width="200" height="180" fill="#f0fdf4" stroke="#16a34a" stroke-width="2"/>`
        },
        {
          title: 'Fold Front Legs Upward',
          desc: 'Fold the two lower triangular corners of the top flap diagonally upward.',
          proTip: 'These flaps become the front legs providing landing balance.',
          math: 'Rotates corners 45° to project out as lateral supports.',
          svg: `<polygon points="200,40 300,140 100,140" fill="#dcfce7" stroke="#cbd5e1" stroke-width="1.5"/>
                <polygon points="100,140 145,60 200,140" fill="#86efac" stroke="#16a34a" stroke-width="2"/>
                <polygon points="300,140 255,60 200,140" fill="#86efac" stroke="#16a34a" stroke-width="2"/>
                <rect x="100" y="140" width="200" height="180" fill="#f0fdf4" stroke="#16a34a" stroke-width="2"/>`
        },
        {
          title: 'Fold Bottom Half Up, Then Sides In',
          desc: 'Fold the bottom rectangle in half upward, then fold the outer sides inward to the centerline.',
          proTip: 'Keep folds compact to strengthen the rear spring chassis.',
          math: 'Reduces rear footprint and doubles layer thickness for structural rigidity.',
          svg: `<polygon points="200,40 260,110 140,110" fill="#86efac" stroke="#16a34a" stroke-width="2"/>
                <rect x="130" y="110" width="140" height="150" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>`
        },
        {
          title: 'The Spring Pleat Fold (Back Legs)',
          desc: 'Fold the entire bottom half upward in half (valley fold), then fold it backward down in half (mountain fold).',
          proTip: 'This accordion Z-fold is the mechanical spring that launches the frog.',
          math: 'A compressed cantilever spring that stores strain energy in its fiber folds.',
          svg: `<polygon points="200,60 260,130 140,130" fill="#86efac" stroke="#16a34a" stroke-width="2"/>
                <rect x="130" y="130" width="140" height="80" fill="#dcfce7" stroke="#16a34a" stroke-width="2"/>
                <rect x="130" y="210" width="140" height="40" fill="#86efac" stroke="#16a34a" stroke-width="2.5"/>
                <line x1="130" y1="210" x2="270" y2="210" stroke="#dc2626" stroke-width="3" stroke-dasharray="8 3"/>`
        },
        {
          title: 'Press & Release to Jump!',
          desc: 'Press down firmly on the rear spring fold with your index finger, slide your finger backward off the edge, and watch the frog leap!',
          proTip: 'Tap the back corner at a 45° angle to convert spring tension into both forward trajectory and flips.',
          math: 'Newton’s 3rd Law: The paper spring pushes down on the table, propelling the frog into parabolic projectile motion.',
          svg: `<ellipse cx="200" cy="180" rx="70" ry="45" fill="#86efac" stroke="#16a34a" stroke-width="2.5"/>
                <polygon points="135,160 80,110 120,130" fill="#4ade80" stroke="#16a34a" stroke-width="2"/>
                <polygon points="265,160 320,110 280,130" fill="#4ade80" stroke="#16a34a" stroke-width="2"/>
                <path d="M 200 135 Q 230 40 280 60" fill="none" stroke="#16a34a" stroke-width="3" stroke-dasharray="6 3" marker-end="url(#yrArrow)"/>
                <text x="200" y="260" font-family="sans-serif" font-size="14" font-weight="800" fill="#16a34a" text-anchor="middle">★ Press rear and slide off to launch!</text>`
        }
      ]
    },

    kabuto: {
      id: 'kabuto',
      name: 'Samurai Helmet (Kabuto)',
      tag: 'Historic Edo Model · 6 Steps',
      difficulty: 'Beginner',
      base: 'Diagonal Triangle Base',
      mathNote: 'Features dramatic bilateral reflection symmetry. The horns and rim use 45° and 90° rotational folds.',
      steps: [
        {
          title: 'Diagonal Triangle Fold',
          desc: 'Fold the square paper in half diagonally to form a large triangle with the point facing away from you.',
          proTip: 'Ensure the bottom folded edge is razor sharp.',
          math: 'Divides square into two congruent isosceles right triangles (45°-45°-90°).',
          svg: `<polygon points="60,60 340,60 200,280" fill="#fefce8" stroke="#ca8a04" stroke-width="2.5"/>`
        },
        {
          title: 'Fold Corners to Center Point',
          desc: 'Fold both top-left and top-right corners down to meet the bottom point, forming a diamond.',
          proTip: 'Align the outer tips flush with the bottom apex.',
          math: 'Reduces the triangle into a 4-layer diamond square.',
          svg: `<polygon points="200,60 300,160 200,260 100,160" fill="#fefce8" stroke="#ca8a04" stroke-width="2.5"/>
                <line x1="200" y1="60" x2="200" y2="260" stroke="#ca8a04" stroke-width="1.5"/>`
        },
        {
          title: 'Fold Points Back to Top',
          desc: 'Fold both points back up to touch the top point.',
          proTip: 'Keep the center seam aligned.',
          math: 'Reverses the flap orientation to prepare for the samurai horns.',
          svg: `<polygon points="200,60 300,160 200,260 100,160" fill="#fefce8" stroke="#cbd5e1" stroke-width="1.5"/>
                <polygon points="200,60 150,160 200,160" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/>
                <polygon points="200,60 250,160 200,160" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/>`
        },
        {
          title: 'Fold the Horns (Kuwagata)',
          desc: 'Fold both top points diagonally outward and upward to create the iconic samurai horns.',
          proTip: 'Angle them symmetrically so both horns flare out at identical angles.',
          math: 'Angular reflection across the vertical meridian line.',
          svg: `<polygon points="200,90 280,180 200,270 120,180" fill="#fefce8" stroke="#ca8a04" stroke-width="2"/>
                <polygon points="160,140 70,70 150,90" fill="#eab308" stroke="#ca8a04" stroke-width="2"/>
                <polygon points="240,140 330,70 250,90" fill="#eab308" stroke="#ca8a04" stroke-width="2"/>`
        },
        {
          title: 'Fold the Rim Layer Upward',
          desc: 'Take the top layer of the bottom point, fold it upward leaving a small triangle at the top, then fold the rim over once more.',
          proTip: 'The double fold creates the sturdy brim of the helmet.',
          math: 'Multi-layer pleating creates structural beam stiffness along the edge.',
          svg: `<polygon points="200,90 280,180 200,270 120,180" fill="#fefce8" stroke="#ca8a04" stroke-width="2"/>
                <polygon points="160,140 70,70 150,90" fill="#eab308" stroke="#ca8a04" stroke-width="2"/>
                <polygon points="240,140 330,70 250,90" fill="#eab308" stroke="#ca8a04" stroke-width="2"/>
                <polygon points="150,170 250,170 200,230" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/>`
        },
        {
          title: 'Tuck Remaining Flap Inside to Open Helmet',
          desc: 'Fold the remaining bottom flap inside the helmet cavity. Open the pocket to wear it on a figurine or fingertip!',
          proTip: 'Tucking the back flap inside locks the entire geometry without any tape or glue.',
          math: 'Interlocking friction pocket provides topological closure.',
          svg: `<polygon points="200,80 290,170 200,260 110,170" fill="#fefce8" stroke="#ca8a04" stroke-width="2.5"/>
                <polygon points="150,130 60,60 140,80" fill="#eab308" stroke="#ca8a04" stroke-width="2"/>
                <polygon points="250,130 340,60 260,80" fill="#eab308" stroke="#ca8a04" stroke-width="2"/>
                <polygon points="140,165 260,165 200,225" fill="#facc15" stroke="#ca8a04" stroke-width="2"/>
                <ellipse cx="200" cy="240" rx="40" ry="12" fill="#ca8a04" opacity="0.3"/>
                <text x="200" y="295" font-family="sans-serif" font-size="14" font-weight="800" fill="#a16207" text-anchor="middle">★ Historic Samurai Kabuto Complete!</text>`
        }
      ]
    },

    sonobe: {
      id: 'sonobe',
      name: 'Modular Sonobe Polyhedron Unit',
      tag: 'Modular Origami · 3D Spatial Geometry · 7 Steps',
      difficulty: 'Easy–Intermediate',
      base: 'Parallelogram Modular Unit',
      mathNote: 'Invented by Mitsunobu Sonobe in the late 1960s. Six identical units interlock at 90° dihedral angles to form a rigid mathematical cube without glue.',
      steps: [
        {
          title: 'Fold Square in Half & Cupboard Fold',
          desc: 'Fold square in half, unfold. Fold top and bottom edges into the horizontal center line (cupboard fold), then unfold.',
          proTip: 'Keep these creases crisp; they form the pocket tracks of the module.',
          math: 'Partitions square into 4 equal horizontal strips of 1/4 width.',
          svg: `<rect x="60" y="30" width="280" height="280" fill="#f8fafc" stroke="#64748b" stroke-width="2"/>
                <line x1="60" y1="100" x2="340" y2="100" stroke="#2563eb" stroke-width="2" stroke-dasharray="6 3"/>
                <line x1="60" y1="170" x2="340" y2="170" stroke="#94a3b8" stroke-width="1.5"/>
                <line x1="60" y1="240" x2="340" y2="240" stroke="#2563eb" stroke-width="2" stroke-dasharray="6 3"/>`
        },
        {
          title: 'Fold Opposite Diagonal Corners Inward',
          desc: 'Fold the top-left corner and bottom-right corner inward to the first crease line.',
          proTip: 'Make sure you fold OPPOSITE corners (top-left and bottom-right) to ensure proper chiral handedness.',
          math: 'Chirality: All Sonobe units must have the identical handedness to interlock into a polyhedron.',
          svg: `<rect x="60" y="30" width="280" height="280" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
                <polygon points="60,100 130,100 60,30" fill="#93c5fd" stroke="#2563eb" stroke-width="2"/>
                <polygon points="340,240 270,240 340,310" fill="#93c5fd" stroke="#2563eb" stroke-width="2"/>`
        },
        {
          title: 'Close Cupboard Doors Over the Corners',
          desc: 'Fold the top and bottom flaps back over the folded corners toward the center.',
          proTip: 'Smooth the paper flat with the palm of your hand.',
          math: 'Locks the folded triangular corners inside the horizontal tracks.',
          svg: `<rect x="60" y="100" width="280" height="140" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
                <line x1="60" y1="170" x2="340" y2="170" stroke="#94a3b8" stroke-width="1.5"/>`
        },
        {
          title: 'Diagonal Triangle Folds & Pocket Tucks',
          desc: 'Fold the bottom-left corner diagonally up to the top edge, tucking its tip into the top flap’s pocket. Repeat for top-right corner.',
          proTip: 'Slide the tab smoothly underneath the flap layer until it seats firmly.',
          math: 'Forms a self-locking parallelogram with two triangular insertion tabs and two pockets.',
          svg: `<polygon points="90,100 310,100 270,240 50,240" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="2.5"/>
                <line x1="160" y1="100" x2="200" y2="240" stroke="#1d4ed8" stroke-width="1.5" stroke-dasharray="4 2"/>`
        },
        {
          title: 'Turn Over & Crease the Square Body',
          desc: 'Flip the unit over. Fold the two triangular tips backward to create a square center with two triangular flaps.',
          proTip: 'Press along the square edges firmly to give the module a clean 90° frame.',
          math: 'Constructs the face boundary of the cube: a central square facet with two adjacent 45° tabs.',
          svg: `<rect x="130" y="100" width="140" height="140" fill="#93c5fd" stroke="#1d4ed8" stroke-width="2.5"/>
                <polygon points="130,100 60,100 130,170" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="2"/>
                <polygon points="270,240 340,240 270,170" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="2"/>`
        },
        {
          title: 'Diagonal Mountain Fold in Center (Sonobe Finished!)',
          desc: 'Fold the center square in half diagonally (mountain fold) to give the unit its 3D dihedral angle.',
          proTip: 'One unit complete! Make 6 units of different colors to build a Sonobe Cube.',
          math: 'The unit provides a 90° dihedral connection between two orthogonal faces of a polyhedron.',
          svg: `<polygon points="130,100 270,100 270,240 130,240" fill="#60a5fa" stroke="#1d4ed8" stroke-width="2.5"/>
                <line x1="130" y1="100" x2="270" y2="240" stroke="#dc2626" stroke-width="3" stroke-dasharray="8 3"/>
                <text x="200" y="275" font-family="sans-serif" font-size="13" font-weight="800" fill="#1e40af" text-anchor="middle">★ Sonobe Module Complete! (Make 6 for Cube)</text>`
        },
        {
          title: 'Assembly: Interlock 6 Units into a 3D Cube',
          desc: 'Insert the triangular tab of unit A into the pocket of unit B. Add unit C to form a 3-way corner. Continue connecting all 6 units into a closed rigid cube!',
          proTip: 'Every face of the cube has two pockets; each tab always slots securely into an adjacent face’s pocket.',
          math: 'Euler characteristic for cube: V - E + F = 8 - 12 + 6 = 2. 6 modules form the 6 faces with zero adhesive.',
          svg: `<polygon points="200,60 290,110 200,160 110,110" fill="#93c5fd" stroke="#1e40af" stroke-width="2"/>
                <polygon points="110,110 200,160 200,270 110,220" fill="#60a5fa" stroke="#1e40af" stroke-width="2"/>
                <polygon points="200,160 290,110 290,220 200,270" fill="#3b82f6" stroke="#1e40af" stroke-width="2"/>
                <text x="200" y="305" font-family="sans-serif" font-size="14" font-weight="800" fill="#1e40af" text-anchor="middle">Interlocking Modular Sonobe Cube!</text>`
        }
      ]
    },

    miura: {
      id: 'miura',
      name: 'Miura-ori Herringbone Unit Tile',
      tag: 'Engineering Tessellation · Auxetic · 4 Steps',
      difficulty: 'Intermediate',
      base: 'Grid Tessellation',
      mathNote: 'Koryo Miura’s rigid fold pattern. All parallelogram facets remain flat while the vertices act as spatial spherical hinges with negative Poisson ratio.',
      steps: [
        {
          title: 'Divide Paper into Grid Columns',
          desc: 'Accordion-fold your sheet into 4 or 8 equal vertical columns.',
          proTip: 'Crease both ways (mountain and valley) so the paper flexes freely.',
          math: 'Divides the spatial domain into regular intervals Δx.',
          svg: `<rect x="60" y="40" width="280" height="260" fill="#f8fafc" stroke="#64748b" stroke-width="2"/>
                <line x1="130" y1="40" x2="130" y2="300" stroke="#2563eb" stroke-width="2" stroke-dasharray="6 3"/>
                <line x1="200" y1="40" x2="200" y2="300" stroke="#dc2626" stroke-width="2" stroke-dasharray="8 3"/>
                <line x1="270" y1="40" x2="270" y2="300" stroke="#2563eb" stroke-width="2" stroke-dasharray="6 3"/>`
        },
        {
          title: 'Introduce the Angled Parallelogram Angle (α ≈ 84°)',
          desc: 'Instead of folding horizontal lines at 90°, fold them at an angle (roughly 84°), zigzagging the direction across each column.',
          proTip: 'The alternating slant is what turns a simple accordion pleat into the auxetic herringbone mesh.',
          math: 'The unit cell angle α (typically 80°–84°) defines the expansion ratio and Poisson ratio: ν_yx = - tan²(α/2).',
          svg: `<rect x="60" y="40" width="280" height="260" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
                <polyline points="60,90 130,110 200,90 270,110 340,90" fill="none" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="8 3"/>
                <polyline points="60,160 130,180 200,160 270,180 340,160" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-dasharray="6 3"/>
                <polyline points="60,230 130,250 200,230 270,250 340,230" fill="none" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="8 3"/>`
        },
        {
          title: 'Assign Mountain / Valley to the Grid',
          desc: 'Along each zigzag row, assign mountains and valleys so every interior vertex satisfies Maekawa (3M, 1V or 1M, 3V).',
          proTip: 'Look closely at each vertex: exactly three creases should be the same type, and one opposite.',
          math: 'Maekawa: |M - V| = 2. Kawasaki: alternating angles θ1+θ3 = θ2+θ4 = 180° ensures flat foldability.',
          svg: `<polygon points="60,90 130,110 130,180 60,160" fill="#f0fdf4" stroke="#dc2626" stroke-width="2"/>
                <polygon points="130,110 200,90 200,160 130,180" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/>
                <polygon points="200,90 270,110 270,180 200,160" fill="#f0fdf4" stroke="#dc2626" stroke-width="2"/>
                <polygon points="270,110 340,90 340,160 270,180" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/>`
        },
        {
          title: 'Collapse the Entire Sheet Simultaneously',
          desc: 'Gently push the opposite corners inward. The entire sheet will collapse neatly into a tiny, compact stack!',
          proTip: 'Never force one corner alone; pull opposite corners simultaneously with two fingers.',
          math: '1 Degree of Freedom (1-DOF): all vertices move synchronously during deployment.',
          svg: `<path d="M 120 70 L 170 85 L 220 70 L 270 85 L 250 250 L 200 235 L 150 250 L 100 235 Z" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/>
                <line x1="80" y1="160" x2="310" y2="160" stroke="#16a34a" stroke-width="3" stroke-dasharray="6 3"/>
                <text x="200" y="285" font-family="sans-serif" font-size="14" font-weight="800" fill="#166534" text-anchor="middle">★ Single-Motion Deployable Tessellation!</text>`
        }
      ]
    },

    waterbomb: {
      id: 'waterbomb',
      name: 'Waterbomb Balloon',
      tag: '3D Inflatable Model · 6 Steps',
      difficulty: 'Beginner',
      base: 'Waterbomb Base',
      mathNote: 'The fundamental base of action origami. Compresses a 2D square into a 3D isometric polyhedron that inflates with air pressure.',
      steps: [
        {
          title: 'Diagonal and Median Creases',
          desc: 'Fold diagonals on one side and horizontal/vertical medians on the reverse side.',
          proTip: 'This sets up the 4-mountain / 4-valley star vertex at the center.',
          math: 'Eight equal sectors pass the angle test; a 4M/4V assignment fails Maekawa, so fold directions must be adjusted for a flat-folded vertex.',
          svg: `<rect x="60" y="30" width="280" height="280" fill="#f8fafc" stroke="#64748b" stroke-width="2"/>
                <line x1="60" y1="30" x2="340" y2="310" stroke="#dc2626" stroke-width="2" stroke-dasharray="8 3"/>
                <line x1="60" y1="310" x2="340" y2="30" stroke="#dc2626" stroke-width="2" stroke-dasharray="8 3"/>
                <line x1="60" y1="170" x2="340" y2="170" stroke="#2563eb" stroke-width="2" stroke-dasharray="6 3"/>`
        },
        {
          title: 'Collapse to Waterbomb Base',
          desc: 'Push the sides inward to collapse into a large triangle with 2 flaps on each side.',
          proTip: 'The center pop-up action is immediate when mountain/valleys are reversed.',
          math: 'Reduces the square into two pairs of stacked right triangles.',
          svg: `<polygon points="200,50 340,270 60,270" fill="#fed7aa" stroke="#ea580c" stroke-width="2.5"/>`
        },
        {
          title: 'Fold 4 Corners to Top Point',
          desc: 'Fold the 4 bottom corners (2 front, 2 back) up to touch the top apex, making a diamond.',
          proTip: 'Ensure corners meet neatly at the top apex.',
          math: 'Bilateral folding reduces flap perimeter and forms side pockets.',
          svg: `<polygon points="200,60 280,160 200,260 120,160" fill="#fed7aa" stroke="#ea580c" stroke-width="2.5"/>`
        },
        {
          title: 'Fold Side Corners to Center',
          desc: 'Fold the left and right corners inward to the center line on both sides.',
          proTip: 'Notice the little pockets created on these flaps.',
          math: 'Prepares the locking mechanism for airtight inflation.',
          svg: `<polygon points="200,60 280,160 200,260 120,160" fill="#ffedd5" stroke="#cbd5e1" stroke-width="1.5"/>
                <polygon points="160,160 200,90 200,230" fill="#fdba74" stroke="#ea580c" stroke-width="2"/>
                <polygon points="240,160 200,90 200,230" fill="#fdba74" stroke="#ea580c" stroke-width="2"/>`
        },
        {
          title: 'Tuck Top Flaps into the Pockets',
          desc: 'Fold the top flaps down and tuck their tips securely into the side pockets.',
          proTip: 'Use a fingernail to open the pocket before inserting the flap tip.',
          math: 'Friction tabs prevent the balloon from bursting when inflated with air.',
          svg: `<polygon points="200,80 260,160 200,240 140,160" fill="#fdba74" stroke="#ea580c" stroke-width="2.5"/>
                <line x1="150" y1="130" x2="190" y2="150" stroke="#c2410c" stroke-width="2"/>
                <line x1="250" y1="130" x2="210" y2="150" stroke="#c2410c" stroke-width="2"/>`
        },
        {
          title: 'Blow into the Hole at the Base to Inflate!',
          desc: 'Find the small hole at the bottom. Blow a firm puff of air into the hole, and the balloon expands into a 3D sphere cube!',
          proTip: 'Hold the four side corners lightly so the air can expand the facets freely.',
          math: 'Gas pressure inside the cavity expands the facets into a truncated octahedron volume.',
          svg: `<rect x="130" y="90" width="140" height="140" rx="25" fill="#fed7aa" stroke="#ea580c" stroke-width="3"/>
                <ellipse cx="200" cy="225" rx="14" ry="7" fill="#c2410c"/>
                <text x="200" y="275" font-family="sans-serif" font-size="14" font-weight="800" fill="#ea580c" text-anchor="middle">★ Inflatable Waterbomb Complete!</text>`
        }
      ]
    },

    fox: {
      id: 'fox',
      name: 'Geometric Fox / Puppy Face',
      tag: 'Beginner Model · 5 Steps',
      difficulty: 'Beginner',
      base: 'Diagonal Base',
      mathNote: 'An ideal introductory model demonstrating angle division, ear symmetry, and folding the muzzle down to produce animal features.',
      steps: [
        {
          title: 'Fold Triangle in Half',
          desc: 'Fold square in half diagonally, then fold that triangle in half again to create a vertical centerline crease, then unfold.',
          proTip: 'The center crease gives you a guide to keep both ears symmetrical.',
          math: 'Constructs the vertical mirror plane.',
          svg: `<polygon points="60,80 340,80 200,280" fill="#fff7ed" stroke="#ea580c" stroke-width="2.5"/>
                <line x1="200" y1="80" x2="200" y2="280" stroke="#2563eb" stroke-width="2" stroke-dasharray="6 3"/>`
        },
        {
          title: 'Fold Ears Diagonally Down',
          desc: 'Fold the top-left and top-right corners diagonally downward at an angle to create the ears.',
          proTip: 'Angle them outwards slightly so they stick out like perky ears.',
          math: 'Rotates corners through 120° angles to project outside the facial polygon.',
          svg: `<polygon points="120,80 280,80 200,260" fill="#fed7aa" stroke="#ea580c" stroke-width="2"/>
                <polygon points="120,80 70,220 150,160" fill="#ea580c" stroke="#c2410c" stroke-width="2"/>
                <polygon points="280,80 330,220 250,160" fill="#ea580c" stroke="#c2410c" stroke-width="2"/>`
        },
        {
          title: 'Fold the Chin Point Upward',
          desc: 'Fold the bottom sharp point slightly upward to flatten the fox/puppy chin.',
          proTip: 'A tiny fold here gives the face a friendly rounded look.',
          math: 'Truncates the vertex, turning a triangle into a pentagon.',
          svg: `<polygon points="120,90 280,90 230,230 170,230" fill="#fed7aa" stroke="#ea580c" stroke-width="2"/>
                <polygon points="120,90 70,220 150,150" fill="#ea580c" stroke="#c2410c" stroke-width="2"/>
                <polygon points="280,90 330,220 250,150" fill="#ea580c" stroke="#c2410c" stroke-width="2"/>`
        },
        {
          title: 'Turn Over to the Front Face',
          desc: 'Turn the model over. You now have two distinct pointed ears and a clean flat face ready for details!',
          proTip: 'Press the model firmly under a book for a minute to keep it flat.',
          math: 'Inverts the view: mountain and valley roles swap perspectives.',
          svg: `<polygon points="130,90 270,90 230,220 170,220" fill="#fed7aa" stroke="#ea580c" stroke-width="2.5"/>
                <polygon points="130,90 70,200 150,140" fill="#f97316" stroke="#ea580c" stroke-width="2"/>
                <polygon points="270,90 330,200 250,140" fill="#f97316" stroke="#ea580c" stroke-width="2"/>`
        },
        {
          title: 'Draw Eyes & Nose!',
          desc: 'Draw two friendly eyes, whiskers, and a button nose at the tip with a marker.',
          proTip: 'Try folding the ears forward or backward to create different animal expressions (fox, puppy, or cat)!',
          math: 'Geometric anthropomorphism: simple polygonal facets suggest facial recognition.',
          svg: `<polygon points="130,90 270,90 230,220 170,220" fill="#fed7aa" stroke="#ea580c" stroke-width="2.5"/>
                <polygon points="130,90 70,200 150,140" fill="#f97316" stroke="#ea580c" stroke-width="2"/>
                <polygon points="270,90 330,200 250,140" fill="#f97316" stroke="#ea580c" stroke-width="2"/>
                <circle cx="170" cy="145" r="7" fill="#0f172a"/>
                <circle cx="230" cy="145" r="7" fill="#0f172a"/>
                <polygon points="195,185 205,185 200,195" fill="#0f172a" data-ink="true"/>
                <line x1="160" y1="180" x2="135" y2="175" stroke="#0f172a" stroke-width="1.5"/>
                <line x1="160" y1="190" x2="135" y2="195" stroke="#0f172a" stroke-width="1.5"/>
                <line x1="240" y1="180" x2="265" y2="175" stroke="#0f172a" stroke-width="1.5"/>
                <line x1="240" y1="190" x2="265" y2="195" stroke="#0f172a" stroke-width="1.5"/>
                <text x="200" y="270" font-family="sans-serif" font-size="14" font-weight="800" fill="#ea580c" text-anchor="middle">★ Completed Fox / Puppy!</text>`
        }
      ]
    }
  };

  /* Workbench State */
  let currentModelKey = 'bookmark';
  let currentStepIndex = 0;
  let isCpView = false;

  function initWorkbench() {
    const ribbon = document.getElementById('og-model-ribbon');
    if (!ribbon) return;

    // Render ribbon buttons
    ribbon.innerHTML = '';
    Object.keys(MODELS).forEach((key) => {
      const m = MODELS[key];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `og-model-btn ${key === currentModelKey ? 'active' : ''}`;
      btn.setAttribute('data-model', key);
      btn.setAttribute('aria-pressed', key === currentModelKey);
      btn.innerHTML = `<span class="og-model-name">${m.name}</span><span class="og-model-tag">${m.tag}</span>`;
      btn.addEventListener('click', () => {
        selectModel(key);
      });
      ribbon.appendChild(btn);
    });

    // Navigation buttons
    const prevBtn = document.getElementById('og-prev-step');
    const nextBtn = document.getElementById('og-next-step');
    const slider = document.getElementById('og-step-slider');
    const toggleStep = document.getElementById('og-view-step');
    const toggleCp = document.getElementById('og-view-cp');

    if (prevBtn) prevBtn.addEventListener('click', () => changeStep(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => changeStep(1));
    if (slider) {
      slider.addEventListener('input', (e) => {
        currentStepIndex = parseInt(e.target.value, 10);
        renderWorkbench();
      });
    }

    if (toggleStep) {
      toggleStep.addEventListener('click', () => {
        isCpView = false;
        toggleStep.classList.add('active');
        if (toggleCp) toggleCp.classList.remove('active');
        renderWorkbench();
      });
    }

    if (toggleCp) {
      toggleCp.addEventListener('click', () => {
        isCpView = true;
        toggleCp.classList.add('active');
        if (toggleStep) toggleStep.classList.remove('active');
        renderWorkbench();
      });
    }

    const ribbonPrev = document.getElementById('og-ribbon-prev');
    const ribbonNext = document.getElementById('og-ribbon-next');
    function updateRibbonNav() {
      if (!ribbonPrev || !ribbonNext) return;
      const maxScroll = Math.max(0, ribbon.scrollWidth - ribbon.clientWidth);
      ribbonPrev.disabled = ribbon.scrollLeft <= 2;
      ribbonNext.disabled = ribbon.scrollLeft >= maxScroll - 2;
    }
    if (ribbonPrev && ribbonNext) {
      ribbonPrev.addEventListener('click', () => {
        ribbon.scrollBy({ left: -260, behavior: 'smooth' });
      });
      ribbonNext.addEventListener('click', () => {
        ribbon.scrollBy({ left: 260, behavior: 'smooth' });
      });
      ribbon.addEventListener('scroll', updateRibbonNav, { passive: true });
      window.addEventListener('resize', updateRibbonNav);
      requestAnimationFrame(updateRibbonNav);
    }

    const workbench = document.querySelector('.og-workbench');
    if (workbench) {
      workbench.addEventListener('keydown', (e) => {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          changeStep(-1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          changeStep(1);
        }
      });
    }

    const tryStudioBtn = document.getElementById('og-try-studio');
    if (tryStudioBtn) {
      tryStudioBtn.addEventListener('click', () => {
        const recipe = tryStudioBtn.dataset.recipe;
        if (!recipe) return;
        window.dispatchEvent(new CustomEvent('origami:load-recipe', { detail: { recipe } }));
        document.getElementById('og-fold-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    renderWorkbench();
  }

  function selectModel(key) {
    currentModelKey = key;
    currentStepIndex = 0;
    isCpView = false;
    document.querySelectorAll('.og-model-btn').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-model') === key);
      b.setAttribute('aria-pressed', b.getAttribute('data-model') === key);
    });
    const toggleStep = document.getElementById('og-view-step');
    const toggleCp = document.getElementById('og-view-cp');
    if (toggleStep) toggleStep.classList.add('active');
    if (toggleCp) toggleCp.classList.remove('active');
    renderWorkbench();
  }

  function changeStep(delta) {
    const model = MODELS[currentModelKey];
    const newIdx = currentStepIndex + delta;
    if (newIdx >= 0 && newIdx < model.steps.length) {
      currentStepIndex = newIdx;
      const tryStudioBtn = document.getElementById('og-try-studio');
    if (tryStudioBtn) {
      tryStudioBtn.addEventListener('click', () => {
        const recipe = tryStudioBtn.dataset.recipe;
        if (!recipe) return;
        window.dispatchEvent(new CustomEvent('origami:load-recipe', { detail: { recipe } }));
        document.getElementById('og-fold-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    renderWorkbench();
    }
  }

  // Keep the instructional geometry intact while giving each paper face a material.
  function applyPaperMaterial(svg) {
    if (!svg) return;
    const ns = 'http://www.w3.org/2000/svg';
    const defs = document.createElementNS(ns, 'defs');
    defs.innerHTML = `<linearGradient id="og-paper-front" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f4d8b0"/><stop offset=".48" stop-color="#e8b980"/><stop offset="1" stop-color="#ca9158"/></linearGradient>
      <linearGradient id="og-paper-back" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#fffdf4"/><stop offset=".6" stop-color="#f3ead8"/><stop offset="1" stop-color="#d9ccb6"/></linearGradient>
      <linearGradient id="og-paper-layer" x2="1" y2="1"><stop stop-color="#dbad76"/><stop offset="1" stop-color="#b9804b"/></linearGradient>
      <filter id="og-paper-grain" x="-10%" y="-10%" width="120%" height="125%"><feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="3" seed="8" result="grain"/><feColorMatrix in="grain" type="matrix" values="0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0 0 0 .12 0"/><feComposite in2="SourceGraphic" operator="in"/><feBlend in="SourceGraphic" mode="soft-light"/><feDropShadow dx="1" dy="2" stdDeviation="1.4" flood-color="#513b28" flood-opacity=".22"/></filter>`;
    svg.prepend(defs);
    svg.querySelectorAll('polygon, rect, ellipse, path').forEach(shape => {
      if (shape.closest('defs') || shape.hasAttribute('data-ink')) return;
      const fill = shape.getAttribute('fill');
      if (!fill || fill === 'none' || !/^#[0-9a-f]{6}$/i.test(fill)) return;
      // White faces stay the uncolored reverse; saturated faces become lower layers.
      const reverse = ['#f8fafc', '#ffffff', '#fefefe', '#fef2f2', '#eff6ff', '#f0fdf4', '#faf5ff', '#fffbeb'].includes(fill.toLowerCase());
      const deep = ['#fca5a5', '#bfdbfe', '#86efac', '#fde68a', '#c4b5fd'].includes(fill.toLowerCase());
      shape.setAttribute('fill', `url(#og-paper-${reverse ? 'back' : deep ? 'layer' : 'front'})`);
      shape.setAttribute('stroke', '#80634a');
      shape.setAttribute('stroke-width', '1.1');
      shape.setAttribute('stroke-linejoin', 'round');
      shape.setAttribute('filter', 'url(#og-paper-grain)');
    });
    svg.querySelectorAll('line, path[fill="none"]').forEach(line => {
      if (line.closest('defs') || line.hasAttribute('marker-end')) return;
      line.setAttribute('stroke-width', '1.25');
      line.setAttribute('stroke-opacity', '.75');
    });
  }

  function renderWorkbench() {
    const model = MODELS[currentModelKey];
    const step = model.steps[currentStepIndex];
    const totalSteps = model.steps.length;

    document.getElementById('og-view-step').setAttribute('aria-pressed', !isCpView);
    document.getElementById('og-view-cp').setAttribute('aria-pressed', isCpView);
    // Counter & text
    const counterEl = document.getElementById('og-step-counter');
    const diffEl = document.getElementById('og-step-diff');
    const titleEl = document.getElementById('og-step-title');
    const descEl = document.getElementById('og-step-desc');
    const tipEl = document.getElementById('og-step-tip');
    const mathEl = document.getElementById('og-step-math');
    const slider = document.getElementById('og-step-slider');
    const prevBtn = document.getElementById('og-prev-step');
    const nextBtn = document.getElementById('og-next-step');
    const viewport = document.getElementById('og-diagram-viewport');

    if (counterEl) counterEl.textContent = `Step ${currentStepIndex + 1} of ${totalSteps}`;
    if (diffEl) diffEl.textContent = `${model.difficulty} · ${model.base}`;
    if (titleEl) titleEl.textContent = step.title;
    if (descEl) descEl.textContent = step.desc;
    if (tipEl) tipEl.innerHTML = `<strong>Pro Tip:</strong> ${step.proTip}`;
    if (mathEl) mathEl.innerHTML = `<strong>Geometric Insight:</strong> ${step.math}`;

    if (slider) {
      slider.max = totalSteps - 1;
      slider.value = currentStepIndex;
    }

    if (prevBtn) prevBtn.disabled = currentStepIndex === 0;
    if (nextBtn) nextBtn.disabled = currentStepIndex === totalSteps - 1;

    // Render SVG
    const cpInfo = CREASE_PATTERNS[currentModelKey];
    const paperKey = document.getElementById('og-paper-key');
    if (paperKey) {
      paperKey.innerHTML = isCpView
        ? `Red dash-dot = mountain · blue dashed = valley<br>${cpInfo ? cpInfo.note : 'Crease pattern diagram.'}`
        : 'Ochre = colored paper · ivory = reverse<br>Shading reveals layers; arrows show the next fold.';
    }

    const tryStudioBtn = document.getElementById('og-try-studio');
    if (tryStudioBtn) {
      const studioMap = { bookmark: 'bookmark', fox: 'fox', miura: 'accordion' };
      const recipeKey = studioMap[currentModelKey];
      tryStudioBtn.hidden = !recipeKey;
      tryStudioBtn.dataset.recipe = recipeKey || '';
    }

    if (viewport) {
      if (isCpView) {
        viewport.innerHTML = renderCreasePatternSVG(model);
      } else {
        viewport.innerHTML = `
          <svg class="og-diagram-svg" viewBox="0 0 400 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${step.title}">
            <defs>
              <marker id="yrArrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#2563eb" />
              </marker>
            </defs>
            ${step.svg}
          </svg>`;
        applyPaperMaterial(viewport.querySelector("svg"));
      }
    }
  }

  const CREASE_PATTERNS = {
    bookmark: {
      note: 'Corner Bookmark: diagonal base crease plus pocket and corner tucks.',
      svg: `
        <rect x="60" y="30" width="280" height="280" fill="#fffaf0" stroke="#0f172a" stroke-width="2.5"/>
        <line x1="60" y1="30" x2="340" y2="310" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="8 5"/>
        <line x1="200" y1="30" x2="340" y2="170" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="8 5"/>
        <line x1="200" y1="30" x2="200" y2="310" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="10 3 2 3"/>
        <line x1="60" y1="170" x2="340" y2="170" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="8 5"/>
        <circle cx="200" cy="170" r="4" fill="#0f172a"/>`
    },
    crane: {
      note: 'Japanese Crane (Bird Base): diagonals, medians, 22.5° petal creases, and neck/tail narrowing.',
      svg: `
        <rect x="60" y="30" width="280" height="280" fill="#fffaf0" stroke="#0f172a" stroke-width="2.5"/>
        <line x1="60" y1="30" x2="340" y2="310" stroke="#dc2626" stroke-width="2" stroke-dasharray="10 3 2 3"/>
        <line x1="60" y1="310" x2="340" y2="30" stroke="#dc2626" stroke-width="2" stroke-dasharray="10 3 2 3"/>
        <line x1="60" y1="170" x2="340" y2="170" stroke="#2563eb" stroke-width="2" stroke-dasharray="8 5"/>
        <line x1="200" y1="30" x2="200" y2="310" stroke="#2563eb" stroke-width="2" stroke-dasharray="8 5"/>
        <path d="M60 30 L142 170 L60 310 M340 30 L258 170 L340 310 M60 30 L200 112 L340 30 M60 310 L200 228 L340 310" fill="none" stroke="#2563eb" stroke-width="1.7" stroke-dasharray="8 5"/>
        <path d="M142 170 L200 112 L258 170 L200 228 Z" fill="none" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="10 3 2 3"/>
        <path d="M340 30 L230 140 M340 30 L290 200 M60 310 L170 200 M60 310 L110 140" fill="none" stroke="#dc2626" stroke-width="1.4" stroke-dasharray="10 3 2 3"/>
        <circle cx="200" cy="170" r="4" fill="#0f172a"/>`
    },
    flappingBird: {
      note: 'Kinetic Flapping Bird: full Bird Base without narrowing creases, keeping wide wing levers.',
      svg: `
        <rect x="60" y="30" width="280" height="280" fill="#fffaf0" stroke="#0f172a" stroke-width="2.5"/>
        <line x1="60" y1="30" x2="340" y2="310" stroke="#dc2626" stroke-width="2" stroke-dasharray="10 3 2 3"/>
        <line x1="60" y1="310" x2="340" y2="30" stroke="#dc2626" stroke-width="2" stroke-dasharray="10 3 2 3"/>
        <line x1="60" y1="170" x2="340" y2="170" stroke="#2563eb" stroke-width="2" stroke-dasharray="8 5"/>
        <line x1="200" y1="30" x2="200" y2="310" stroke="#2563eb" stroke-width="2" stroke-dasharray="8 5"/>
        <path d="M60 30 L142 170 L60 310 M340 30 L258 170 L340 310 M60 30 L200 112 L340 30 M60 310 L200 228 L340 310" fill="none" stroke="#2563eb" stroke-width="1.8" stroke-dasharray="8 5"/>
        <path d="M142 170 L200 112 L258 170 L200 228 Z" fill="none" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="10 3 2 3"/>
        <circle cx="200" cy="170" r="4" fill="#0f172a"/>`
    },
    frog: {
      note: 'Jumping Frog (2:1 rectangle): upper Waterbomb X-crease + lower Z-spring accordion pleats.',
      svg: `
        <rect x="115" y="25" width="170" height="295" fill="#fffaf0" stroke="#0f172a" stroke-width="2.5"/>
        <line x1="115" y1="25" x2="285" y2="195" stroke="#2563eb" stroke-width="2" stroke-dasharray="8 5"/>
        <line x1="285" y1="25" x2="115" y2="195" stroke="#2563eb" stroke-width="2" stroke-dasharray="8 5"/>
        <line x1="115" y1="110" x2="285" y2="110" stroke="#dc2626" stroke-width="2" stroke-dasharray="10 3 2 3"/>
        <line x1="115" y1="195" x2="285" y2="195" stroke="#2563eb" stroke-width="2" stroke-dasharray="8 5"/>
        <line x1="157" y1="195" x2="157" y2="320" stroke="#2563eb" stroke-width="1.8" stroke-dasharray="8 5"/>
        <line x1="243" y1="195" x2="243" y2="320" stroke="#2563eb" stroke-width="1.8" stroke-dasharray="8 5"/>
        <line x1="115" y1="240" x2="285" y2="240" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="10 3 2 3"/>
        <line x1="115" y1="280" x2="285" y2="280" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="8 5"/>
        <circle cx="200" cy="110" r="4" fill="#0f172a"/>`
    },
    kabuto: {
      note: 'Samurai Kabuto: main diagonal, corner-to-apex diamond creases, horn flares, and rim pleats.',
      svg: `
        <rect x="60" y="30" width="280" height="280" fill="#fffaf0" stroke="#0f172a" stroke-width="2.5"/>
        <line x1="60" y1="30" x2="340" y2="310" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="8 5"/>
        <line x1="60" y1="170" x2="200" y2="30" stroke="#2563eb" stroke-width="2" stroke-dasharray="8 5"/>
        <line x1="200" y1="310" x2="340" y2="170" stroke="#2563eb" stroke-width="2" stroke-dasharray="8 5"/>
        <line x1="130" y1="100" x2="340" y2="30" stroke="#dc2626" stroke-width="2" stroke-dasharray="10 3 2 3"/>
        <line x1="270" y1="240" x2="340" y2="30" stroke="#dc2626" stroke-width="2" stroke-dasharray="10 3 2 3"/>
        <line x1="60" y1="240" x2="130" y2="310" stroke="#2563eb" stroke-width="2" stroke-dasharray="8 5"/>`
    },
    sonobe: {
      note: 'Sonobe Unit: quarter-grid cupboard creases, chiral 45° corner folds, and central dihedral crease.',
      svg: `
        <rect x="60" y="30" width="280" height="280" fill="#fffaf0" stroke="#0f172a" stroke-width="2.5"/>
        <line x1="60" y1="100" x2="340" y2="100" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="8 5"/>
        <line x1="60" y1="170" x2="340" y2="170" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 3"/>
        <line x1="60" y1="240" x2="340" y2="240" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="8 5"/>
        <line x1="60" y1="100" x2="130" y2="30" stroke="#2563eb" stroke-width="2" stroke-dasharray="8 5"/>
        <line x1="270" y1="310" x2="340" y2="240" stroke="#2563eb" stroke-width="2" stroke-dasharray="8 5"/>
        <line x1="130" y1="100" x2="200" y2="240" stroke="#2563eb" stroke-width="2" stroke-dasharray="8 5"/>
        <line x1="200" y1="100" x2="270" y2="240" stroke="#2563eb" stroke-width="2" stroke-dasharray="8 5"/>
        <line x1="130" y1="240" x2="270" y2="100" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="10 3 2 3"/>
        <line x1="130" y1="100" x2="130" y2="240" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="10 3 2 3"/>
        <line x1="270" y1="100" x2="270" y2="240" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="10 3 2 3"/>`
    },
    miura: {
      note: 'Miura-ori Tessellation: alternating 3M/1V and 1M/3V degree-4 vertices along slanted zigzag rows.',
      svg: `
        <rect x="60" y="30" width="280" height="280" fill="#fffaf0" stroke="#0f172a" stroke-width="2.5"/>
        <line x1="130" y1="30" x2="130" y2="310" stroke="#dc2626" stroke-width="2" stroke-dasharray="10 3 2 3"/>
        <line x1="200" y1="30" x2="200" y2="310" stroke="#2563eb" stroke-width="2" stroke-dasharray="8 5"/>
        <line x1="270" y1="30" x2="270" y2="310" stroke="#dc2626" stroke-width="2" stroke-dasharray="10 3 2 3"/>
        <polyline points="60,88 130,104 200,88 270,104 340,88" fill="none" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="10 3 2 3"/>
        <polyline points="60,158 130,174 200,158 270,174 340,158" fill="none" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="8 5"/>
        <polyline points="60,228 130,244 200,228 270,244 340,228" fill="none" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="10 3 2 3"/>
        <circle cx="130" cy="104" r="3.5" fill="#0f172a"/><circle cx="200" cy="158" r="3.5" fill="#0f172a"/><circle cx="270" cy="244" r="3.5" fill="#0f172a"/>`
    },
    waterbomb: {
      note: 'Waterbomb Balloon: mountain diagonals + valley medians (6M/2V at center) and pocket-lock creases.',
      svg: `
        <rect x="60" y="30" width="280" height="280" fill="#fffaf0" stroke="#0f172a" stroke-width="2.5"/>
        <line x1="60" y1="30" x2="340" y2="310" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="10 3 2 3"/>
        <line x1="60" y1="310" x2="340" y2="30" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="10 3 2 3"/>
        <line x1="60" y1="170" x2="340" y2="170" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="8 5"/>
        <line x1="200" y1="30" x2="200" y2="310" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="8 5"/>
        <path d="M130 100 L200 170 L270 100 M130 240 L200 170 L270 240" fill="none" stroke="#2563eb" stroke-width="1.8" stroke-dasharray="8 5"/>
        <circle cx="200" cy="170" r="4" fill="#0f172a"/>`
    },
    fox: {
      note: 'Geometric Fox / Puppy: main diagonal crease, symmetric ear folds, and chin truncation.',
      svg: `
        <rect x="60" y="30" width="280" height="280" fill="#fffaf0" stroke="#0f172a" stroke-width="2.5"/>
        <line x1="60" y1="30" x2="340" y2="310" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="8 5"/>
        <line x1="60" y1="310" x2="340" y2="30" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 3"/>
        <line x1="200" y1="170" x2="155" y2="30" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="8 5"/>
        <line x1="200" y1="170" x2="340" y2="215" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="8 5"/>
        <line x1="285" y1="30" x2="340" y2="85" stroke="#dc2626" stroke-width="2" stroke-dasharray="10 3 2 3"/>
        <circle cx="200" cy="170" r="4" fill="#0f172a"/>`
    }
  };

  function renderCreasePatternSVG(model) {
    const cp = CREASE_PATTERNS[model.id] || CREASE_PATTERNS.crane;
    return `
      <svg class="og-diagram-svg" viewBox="0 0 400 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Crease Pattern for ${model.name}">
        ${cp.svg}
        <rect x="60" y="322" width="280" height="28" rx="6" fill="rgba(255,255,255,0.92)" stroke="#cbd5e1" stroke-width="1"/>
        <line x1="78" y1="336" x2="110" y2="336" stroke="#dc2626" stroke-width="2.4" stroke-dasharray="10 3 2 3"/>
        <text x="116" y="340" font-family="sans-serif" font-size="11" fill="#dc2626" font-weight="700">Mountain</text>
        <line x1="208" y1="336" x2="240" y2="336" stroke="#2563eb" stroke-width="2.4" stroke-dasharray="8 5"/>
        <text x="246" y="340" font-family="sans-serif" font-size="11" fill="#2563eb" font-weight="700">Valley</text>
        <text x="200" y="16" font-family="sans-serif" font-size="12" font-weight="800" fill="#0f172a" text-anchor="middle">${model.name} · Crease Pattern</text>
      </svg>`;
  }

  /* ══════════════════════════════════════════════════════════════════
     2. LAB 1: HUZITA AXIOMS & ANGLE TRISECTION LAB
     ══════════════════════════════════════════════════════════════════ */

  const AXIOMS_DATA = [
    {
      num: 1,
      title: 'Axiom 1: Line through Two Points',
      formal: 'Given two points P₁ and P₂, fold a unique line passing through both.',
      degree: 'Euclidean Degree 1',
      desc: 'Matches Euclid’s Postulate 1: A straight line may be drawn from any one point to any other point.',
      svg: `<rect x="50" y="30" width="300" height="240" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/>
            <circle cx="110" cy="200" r="6" fill="#dc2626"/><text x="100" y="225" font-family="sans-serif" font-size="12" font-weight="700" fill="#dc2626">P₁</text>
            <circle cx="280" cy="90" r="6" fill="#dc2626"/><text x="290" y="90" font-family="sans-serif" font-size="12" font-weight="700" fill="#dc2626">P₂</text>
            <line x1="60" y1="232" x2="330" y2="58" stroke="#2563eb" stroke-width="3" stroke-dasharray="8 4"/>
            <text x="200" y="255" font-family="sans-serif" font-size="12" font-weight="700" fill="#2563eb" text-anchor="middle">Crease line L = P₁P₂</text>`
    },
    {
      num: 2,
      title: 'Axiom 2: Point onto Point (Perpendicular Bisector)',
      formal: 'Given two points P₁ and P₂, fold P₁ directly onto P₂.',
      degree: 'Euclidean Degree 2',
      desc: 'Constructs the perpendicular bisector of segment P₁P₂ without measuring or drawing compass arcs.',
      svg: `<rect x="50" y="30" width="300" height="240" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/>
            <circle cx="110" cy="150" r="6" fill="#dc2626"/><text x="95" y="155" font-family="sans-serif" font-size="12" font-weight="700" fill="#dc2626">P₁</text>
            <circle cx="290" cy="150" r="6" fill="#dc2626"/><text x="305" y="155" font-family="sans-serif" font-size="12" font-weight="700" fill="#dc2626">P₂</text>
            <path d="M 120 140 Q 200 90 280 140" fill="none" stroke="#ea580c" stroke-width="2.5" stroke-dasharray="4 3"/>
            <line x1="200" y1="45" x2="200" y2="255" stroke="#2563eb" stroke-width="3" stroke-dasharray="8 4"/>
            <text x="200" y="255" font-family="sans-serif" font-size="12" font-weight="700" fill="#2563eb" text-anchor="middle">Perpendicular Bisector</text>`
    },
    {
      num: 3,
      title: 'Axiom 3: Line onto Line (Angle Bisector)',
      formal: 'Given two lines L₁ and L₂, fold L₁ onto L₂.',
      degree: 'Euclidean Degree 2',
      desc: 'Constructs the angle bisector between intersecting lines (or the parallel midline if lines are parallel).',
      svg: `<rect x="50" y="30" width="300" height="240" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/>
            <line x1="80" y1="230" x2="310" y2="230" stroke="#0f172a" stroke-width="2.5"/><text x="320" y="235" font-family="sans-serif" font-size="12" font-weight="700" fill="#0f172a">L₁</text>
            <line x1="80" y1="230" x2="270" y2="60" stroke="#0f172a" stroke-width="2.5"/><text x="280" y="65" font-family="sans-serif" font-size="12" font-weight="700" fill="#0f172a">L₂</text>
            <line x1="80" y1="230" x2="315" y2="135" stroke="#2563eb" stroke-width="3" stroke-dasharray="8 4"/>
            <text x="200" y="255" font-family="sans-serif" font-size="12" font-weight="700" fill="#2563eb" text-anchor="middle">Angle Bisector (Halves the Angle)</text>`
    },
    {
      num: 4,
      title: 'Axiom 4: Perpendicular through Point',
      formal: 'Given a point P and line L, fold a line through P perpendicular to L.',
      degree: 'Euclidean Degree 2',
      desc: 'Fold L onto itself so the crease passes through P. Automatically drops a true geometric perpendicular.',
      svg: `<rect x="50" y="30" width="300" height="240" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/>
            <line x1="60" y1="200" x2="340" y2="200" stroke="#0f172a" stroke-width="2.5"/><text x="330" y="190" font-family="sans-serif" font-size="12" font-weight="700" fill="#0f172a">L</text>
            <circle cx="210" cy="90" r="6" fill="#dc2626"/><text x="225" y="95" font-family="sans-serif" font-size="12" font-weight="700" fill="#dc2626">P</text>
            <line x1="210" y1="45" x2="210" y2="255" stroke="#2563eb" stroke-width="3" stroke-dasharray="8 4"/>
            <path d="M 210 185 L 225 185 L 225 200" fill="none" stroke="#2563eb" stroke-width="1.5"/>
            <text x="200" y="255" font-family="sans-serif" font-size="12" font-weight="700" fill="#2563eb" text-anchor="middle">Perpendicular at P (90°)</text>`
    },
    {
      num: 5,
      title: 'Axiom 5: Point to Line through Point',
      formal: 'Given two points P₁, P₂ and line L, fold P₁ onto L with the crease passing through P₂.',
      degree: 'Euclidean Degree 2',
      desc: 'Can have 0, 1, or 2 solutions. Equivalent to finding the intersection of line L with a circle centered at P₂ with radius P₁P₂.',
      svg: `<rect x="50" y="30" width="300" height="240" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/>
            <line x1="60" y1="210" x2="340" y2="210" stroke="#0f172a" stroke-width="2.5"/><text x="330" y="200" font-family="sans-serif" font-size="12" font-weight="700" fill="#0f172a">L</text>
            <circle cx="120" cy="110" r="6" fill="#dc2626"/><text x="105" y="105" font-family="sans-serif" font-size="12" font-weight="700" fill="#dc2626">P₁</text>
            <circle cx="240" cy="140" r="6" fill="#dc2626"/><text x="255" y="145" font-family="sans-serif" font-size="12" font-weight="700" fill="#dc2626">P₂</text>
            <line x1="180" y1="45" x2="270" y2="255" stroke="#2563eb" stroke-width="3" stroke-dasharray="8 4"/>
            <text x="200" y="255" font-family="sans-serif" font-size="12" font-weight="700" fill="#2563eb" text-anchor="middle">Crease through P₂ placing P₁ on L</text>`
    },
    {
      num: 6,
      title: 'Axiom 6: Double Alignment (The Cubic Solver!)',
      formal: 'Given points P₁, P₂ and lines L₁, L₂, fold P₁ onto L₁ AND P₂ onto L₂ simultaneously.',
      degree: 'CUBIC EQUATION (Degree 3!)',
      desc: 'This is the most powerful fold in origami mathematics! It simultaneously constructs a common tangent to two parabolas, solving arbitrary cubic polynomials. Trisects any angle and doubles the cube!',
      svg: `<rect x="50" y="30" width="300" height="240" rx="8" fill="#fffbeb" stroke="#f59e0b" stroke-width="2"/>
            <line x1="60" y1="70" x2="260" y2="70" stroke="#0f172a" stroke-width="2"/><text x="270" y="75" font-family="sans-serif" font-size="12" font-weight="700" fill="#0f172a">L₁</text>
            <line x1="60" y1="210" x2="340" y2="210" stroke="#0f172a" stroke-width="2"/><text x="330" y="200" font-family="sans-serif" font-size="12" font-weight="700" fill="#0f172a">L₂</text>
            <circle cx="120" cy="130" r="6" fill="#dc2626"/><text x="105" y="135" font-family="sans-serif" font-size="12" font-weight="700" fill="#dc2626">P₁</text>
            <circle cx="260" cy="140" r="6" fill="#dc2626"/><text x="275" y="145" font-family="sans-serif" font-size="12" font-weight="700" fill="#dc2626">P₂</text>
            <line x1="80" y1="230" x2="300" y2="50" stroke="#b45309" stroke-width="3.5" stroke-dasharray="8 4"/>
            <text x="200" y="255" font-family="sans-serif" font-size="12" font-weight="800" fill="#b45309" text-anchor="middle">★ Simultaneous Tangent (Solves x³ + ax + b = 0)</text>`
    },
    {
      num: 7,
      title: 'Axiom 7: Point to Line Perpendicular to Line',
      formal: 'Given a point P and lines L₁, L₂, fold P onto L₁ with the crease perpendicular to L₂.',
      degree: 'Euclidean Degree 2',
      desc: 'Discovered by Koshiro Hatori in 2001, completing the seven axioms of origami geometric construction.',
      svg: `<rect x="50" y="30" width="300" height="240" rx="8" fill="#f8fafc" stroke="#94a3b8" stroke-width="1.5"/>
            <line x1="60" y1="200" x2="340" y2="200" stroke="#0f172a" stroke-width="2.5"/><text x="330" y="190" font-family="sans-serif" font-size="12" font-weight="700" fill="#0f172a">L₁</text>
            <line x1="90" y1="45" x2="90" y2="255" stroke="#0f172a" stroke-width="2.5"/><text x="95" y="60" font-family="sans-serif" font-size="12" font-weight="700" fill="#0f172a">L₂</text>
            <circle cx="210" cy="110" r="6" fill="#dc2626"/><text x="225" y="115" font-family="sans-serif" font-size="12" font-weight="700" fill="#dc2626">P</text>
            <line x1="60" y1="155" x2="340" y2="155" stroke="#2563eb" stroke-width="3" stroke-dasharray="8 4"/>
            <text x="200" y="255" font-family="sans-serif" font-size="12" font-weight="700" fill="#2563eb" text-anchor="middle">Crease ⊥ L₂ placing P on L₁</text>`
    }
  ];

  let currentAxiomIndex = 5; // Default to Axiom 6 (the cubic star)
  let trisectStep = 3;

  function initAxiomLab() {
    const pillsWrap = document.getElementById('og-axiom-pills');
    if (!pillsWrap) return;

    pillsWrap.innerHTML = '';
    AXIOMS_DATA.forEach((ax, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `og-axiom-pill ${idx === currentAxiomIndex ? 'active' : ''}`;
      btn.textContent = `Axiom ${ax.num} ${ax.num === 6 ? '★' : ''}`;
      btn.addEventListener('click', () => {
        currentAxiomIndex = idx;
        pillsWrap.querySelectorAll('.og-axiom-pill').forEach((p, i) => {
          p.classList.toggle('active', i === idx);
        });
        renderAxiomDisplay();
      });
      pillsWrap.appendChild(btn);
    });

    renderAxiomDisplay();

    // Abe Axiom 6 trisection stepper & slider
    const trisectSlider = document.getElementById('og-trisect-angle');
    const stepBtns = document.querySelectorAll('#og-trisect-steps button');
    function updateTrisect() {
      const val = parseFloat(trisectSlider?.value || 60);
      const out = document.getElementById('og-trisect-val');
      const slice = document.getElementById('og-trisect-slice');
      if (out) out.textContent = `${val.toFixed(1)}°`;
      if (slice) slice.textContent = `${(val / 3).toFixed(2)}°`;
      renderTrisectionSVG(val, trisectStep);
    }
    stepBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        trisectStep = parseInt(btn.dataset.tstep, 10);
        stepBtns.forEach((b, i) => b.classList.toggle('active', i === trisectStep));
        updateTrisect();
      });
    });
    if (trisectSlider) {
      trisectSlider.addEventListener('input', updateTrisect);
      updateTrisect();
    }
  }

  function renderAxiomDisplay() {
    const ax = AXIOMS_DATA[currentAxiomIndex];
    const titleEl = document.getElementById('og-ax-title');
    const degreeEl = document.getElementById('og-ax-degree');
    const formalEl = document.getElementById('og-ax-formal');
    const descEl = document.getElementById('og-ax-desc');
    const stageEl = document.getElementById('og-ax-stage');

    if (titleEl) titleEl.textContent = ax.title;
    if (degreeEl) degreeEl.textContent = ax.degree;
    if (formalEl) formalEl.textContent = ax.formal;
    if (descEl) descEl.textContent = ax.desc;
    if (stageEl) {
      stageEl.innerHTML = `
        <svg viewBox="0 0 400 280" width="100%" height="280" xmlns="http://www.w3.org/2000/svg">
          ${ax.svg}
        </svg>`;
    }
  }

  function renderTrisectionSVG(angleDeg, step = 3) {
    const stage = document.getElementById('og-trisect-stage');
    const captionEl = document.getElementById('og-trisect-caption');
    if (!stage) return;

    const theta = (angleDeg * Math.PI) / 180;
    const beta = theta / 3;
    const d = Math.min(0.24, 0.72 * Math.tan(beta));

    // Square [0, 1]^2 mapped to SVG
    const ox = 55, oy = 225, S = 185;
    const sx = (x) => ox + x * S;
    const sy = (y) => oy - y * S;

    const P1 = { x: 0, y: 0 };
    const M = { x: 0, y: d };
    const P2 = { x: 0, y: 2 * d };

    const cotB = 1 / Math.tan(beta);
    const sinB = Math.sin(beta);
    const cosB = Math.cos(beta);
    const P1p = { x: d * cotB, y: d };
    const P2p = { x: d * cotB * (1 - 4 * sinB * sinB), y: d * (3 - 4 * sinB * sinB) };
    const Mp = { x: (P1p.x + P2p.x) / 2, y: (P1p.y + P2p.y) / 2 };
    const H = { x: P1p.x, y: 0 };

    // Fold line F: x cos(beta) + y sin(beta) = c
    const c = d / (2 * sinB);
    const foldHits = [];
    const pushHit = (x, y) => {
      if (x >= -1e-6 && x <= 1 + 1e-6 && y >= -1e-6 && y <= 1 + 1e-6) {
        if (!foldHits.some((p) => Math.hypot(p.x - x, p.y - y) < 1e-4)) foldHits.push({ x, y });
      }
    };
    pushHit(0, c / sinB);
    pushHit(1, (c - cosB) / sinB);
    pushHit(c / cosB, 0);
    pushHit((c - sinB) / cosB, 1);

    // Reflected corner flap for Step 2
    const reflect = (p) => {
      const dist = p.x * cosB + p.y * sinB - c;
      return { x: p.x - 2 * dist * cosB, y: p.y - 2 * dist * sinB };
    };
    const sqCorners = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
    const flapPoly = [];
    for (let i = 0; i < 4; i++) {
      const p = sqCorners[i], q = sqCorners[(i + 1) % 4];
      const dp = p.x * cosB + p.y * sinB - c;
      const dq = q.x * cosB + q.y * sinB - c;
      if (dp <= 1e-6) flapPoly.push(reflect(p));
      if (dp * dq < -1e-9) {
        const t = dp / (dp - dq);
        flapPoly.push({ x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) });
      }
    }

    // Target angle ray clipped to square
    const rayLen = Math.min(1 / Math.cos(theta), 1 / Math.sin(theta));
    const rayEnd = { x: rayLen * Math.cos(theta), y: rayLen * Math.sin(theta) };
    const r1End = { x: Math.min(1, 0.98 / Math.cos(beta)) * Math.cos(beta), y: Math.min(1, 0.98 / Math.cos(beta)) * Math.sin(beta) };
    const r2End = { x: Math.min(1 / Math.cos(2 * beta), 1 / Math.sin(2 * beta)), y: Math.min(1 / Math.cos(2 * beta), 1 / Math.sin(2 * beta)) };
    const r2Pt = { x: r2End.x * Math.cos(2 * beta), y: r2End.y * Math.sin(2 * beta) };

    const captions = [
      'Step 1: Mark target angle θ from bottom-left corner O, then fold two equally spaced horizontal parallel lines L₁ (y = d) and L₂ (y = 2d).',
      'Step 2 (Axiom 6): Fold a single crease placing P₁ onto L₁ (at P₁′) AND P₂ onto the target ray Lθ (at P₂′) simultaneously.',
      `Step 3: Unfold the corner. The rays from O through P₁′ and M′ split θ = ${angleDeg}° into three equal ${(angleDeg / 3).toFixed(1)}° slices.`,
      `Step 4 (Proof): Since P₁M = MP₂ = d, their reflected images satisfy P₁′M′ = M′P₂′ = d and P₁′P₂′ ⊥ OM′. By HL congruence, △OHP₁′ ≅ △OM′P₁′ ≅ △OM′P₂′, so all three angles at O equal θ/3 = ${(angleDeg / 3).toFixed(1)}°.`
    ];
    if (captionEl) captionEl.textContent = captions[step] || captions[3];

    let overlay = '';
    if (step >= 1 && foldHits.length >= 2) {
      if (step === 1 && flapPoly.length >= 3) {
        const ptsStr = flapPoly.map((p) => `${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
        overlay += `<polygon points="${ptsStr}" fill="rgba(230, 164, 92, 0.45)" stroke="#b45309" stroke-width="1.8"/>`;
      }
      overlay += `<line x1="${sx(foldHits[0].x).toFixed(1)}" y1="${sy(foldHits[0].y).toFixed(1)}" x2="${sx(foldHits[1].x).toFixed(1)}" y2="${sy(foldHits[1].y).toFixed(1)}" stroke="#dc2626" stroke-width="2.6" stroke-dasharray="7 4"/>`;
      overlay += `<path d="M ${sx(P1.x)} ${sy(P1.y)} Q ${(sx(P1.x) + sx(P1p.x)) / 2} ${sy(P1p.y) + 28} ${sx(P1p.x).toFixed(1)} ${sy(P1p.y).toFixed(1)}" fill="none" stroke="#d97706" stroke-width="1.8" stroke-dasharray="3 2" marker-end="url(#abeArrow)"/>`;
      overlay += `<path d="M ${sx(P2.x)} ${sy(P2.y)} Q ${(sx(P2.x) + sx(P2p.x)) / 2} ${Math.min(sy(P2.y), sy(P2p.y)) - 18} ${sx(P2p.x).toFixed(1)} ${sy(P2p.y).toFixed(1)}" fill="none" stroke="#d97706" stroke-width="1.8" stroke-dasharray="3 2" marker-end="url(#abeArrow)"/>`;
    }
    if (step >= 2) {
      overlay += `<line x1="${sx(0)}" y1="${sy(0)}" x2="${sx(r1End.x).toFixed(1)}" y2="${sy(r1End.y).toFixed(1)}" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="5 3"/>`;
      overlay += `<line x1="${sx(0)}" y1="${sy(0)}" x2="${sx(r2Pt.x).toFixed(1)}" y2="${sy(r2Pt.y).toFixed(1)}" stroke="#2563eb" stroke-width="2.2" stroke-dasharray="5 3"/>`;
    }
    if (step === 3) {
      overlay += `
        <polygon points="${sx(0)},${sy(0)} ${sx(H.x).toFixed(1)},${sy(H.y).toFixed(1)} ${sx(P1p.x).toFixed(1)},${sy(P1p.y).toFixed(1)}" fill="rgba(22, 163, 74, 0.16)" stroke="#16a34a" stroke-width="1.5"/>
        <polygon points="${sx(0)},${sy(0)} ${sx(P1p.x).toFixed(1)},${sy(P1p.y).toFixed(1)} ${sx(Mp.x).toFixed(1)},${sy(Mp.y).toFixed(1)}" fill="rgba(37, 99, 235, 0.15)" stroke="#2563eb" stroke-width="1.5"/>
        <polygon points="${sx(0)},${sy(0)} ${sx(Mp.x).toFixed(1)},${sy(Mp.y).toFixed(1)} ${sx(P2p.x).toFixed(1)},${sy(P2p.y).toFixed(1)}" fill="rgba(217, 119, 6, 0.15)" stroke="#d97706" stroke-width="1.5"/>
        <line x1="${sx(P1p.x).toFixed(1)}" y1="${sy(P1p.y).toFixed(1)}" x2="${sx(P2p.x).toFixed(1)}" y2="${sy(P2p.y).toFixed(1)}" stroke="#0f172a" stroke-width="1.6"/>
        <line x1="${sx(H.x).toFixed(1)}" y1="${sy(H.y).toFixed(1)}" x2="${sx(P1p.x).toFixed(1)}" y2="${sy(P1p.y).toFixed(1)}" stroke="#16a34a" stroke-width="1.6"/>`;
    }

    stage.innerHTML = `
      <svg viewBox="0 0 380 260" width="100%" height="260" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="abeArrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="#d97706"/>
          </marker>
        </defs>
        <rect width="380" height="260" rx="8" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1.5"/>
        <!-- Origami square sheet -->
        <rect x="${ox}" y="${oy - S}" width="${S}" height="${S}" fill="#fffdf7" stroke="#94a3b8" stroke-width="1.5"/>
        <!-- Parallel guides L1 and L2 -->
        <line x1="${ox}" y1="${sy(d).toFixed(1)}" x2="${ox + S}" y2="${sy(d).toFixed(1)}" stroke="#64748b" stroke-width="1.4" stroke-dasharray="4 4"/>
        <text x="${ox + S + 6}" y="${sy(d).toFixed(1) + 4}" font-family="sans-serif" font-size="11" font-weight="700" fill="#475569">L₁ (y=d)</text>
        <line x1="${ox}" y1="${sy(2 * d).toFixed(1)}" x2="${ox + S}" y2="${sy(2 * d).toFixed(1)}" stroke="#64748b" stroke-width="1.4" stroke-dasharray="4 4"/>
        <text x="${ox + S + 6}" y="${sy(2 * d).toFixed(1) + 4}" font-family="sans-serif" font-size="11" font-weight="700" fill="#475569">L₂ (y=2d)</text>
        <!-- Bottom edge & Target angle ray -->
        <line x1="${ox}" y1="${oy}" x2="${ox + S}" y2="${oy}" stroke="#0f172a" stroke-width="2.4"/>
        <line x1="${ox}" y1="${oy}" x2="${sx(rayEnd.x).toFixed(1)}" y2="${sy(rayEnd.y).toFixed(1)}" stroke="#0f172a" stroke-width="2.4"/>
        <text x="${Math.min(315, sx(rayEnd.x) + 6).toFixed(1)}" y="${Math.max(20, sy(rayEnd.y) - 4).toFixed(1)}" font-family="sans-serif" font-size="11" font-weight="800" fill="#0f172a">Lθ (${angleDeg}°)</text>
        ${overlay}
        <!-- Marked edge points -->
        <circle cx="${sx(P1.x)}" cy="${sy(P1.y)}" r="4.5" fill="#dc2626"/>
        <text x="${sx(P1.x) - 20}" y="${sy(P1.y) + 4}" font-family="sans-serif" font-size="11" font-weight="700" fill="#dc2626">P₁</text>
        <circle cx="${sx(M.x)}" cy="${sy(M.y).toFixed(1)}" r="4" fill="#2563eb"/>
        <text x="${sx(M.x) - 18}" y="${sy(M.y).toFixed(1) + 4}" font-family="sans-serif" font-size="11" font-weight="700" fill="#2563eb">M</text>
        <circle cx="${sx(P2.x)}" cy="${sy(P2.y).toFixed(1)}" r="4.5" fill="#dc2626"/>
        <text x="${sx(P2.x) - 20}" y="${sy(P2.y).toFixed(1) + 4}" font-family="sans-serif" font-size="11" font-weight="700" fill="#dc2626">P₂</text>
        ${step >= 1 ? `
          <circle cx="${sx(P1p.x).toFixed(1)}" cy="${sy(P1p.y).toFixed(1)}" r="4.5" fill="#b45309"/>
          <text x="${sx(P1p.x).toFixed(1) + 6}" y="${sy(P1p.y).toFixed(1) + 12}" font-family="sans-serif" font-size="11" font-weight="700" fill="#b45309">P₁′</text>
          <circle cx="${sx(Mp.x).toFixed(1)}" cy="${sy(Mp.y).toFixed(1)}" r="4" fill="#2563eb"/>
          <text x="${sx(Mp.x).toFixed(1) + 6}" y="${sy(Mp.y).toFixed(1) + 4}" font-family="sans-serif" font-size="11" font-weight="700" fill="#2563eb">M′</text>
          <circle cx="${sx(P2p.x).toFixed(1)}" cy="${sy(P2p.y).toFixed(1)}" r="4.5" fill="#b45309"/>
          <text x="${sx(P2p.x).toFixed(1) - 18}" y="${sy(P2p.y).toFixed(1) - 6}" font-family="sans-serif" font-size="11" font-weight="700" fill="#b45309">P₂′</text>
        ` : ''}
      </svg>`;
  }

  /* ══════════════════════════════════════════════════════════════════
     3. LAB 2: KAWASAKI, MAEKAWA & BIG-LITTLE-BIG VERTEX ANALYZER
     ══════════════════════════════════════════════════════════════════ */

  const vertexState = {
    degree: 4,
    angles: [60, 120, 120, 60],
    folds: ['M', 'M', 'M', 'V']
  };

  function checkBigLittleBig(angles, folds) {
    const a = angles.slice();
    const f = folds.slice();
    while (a.length > 2) {
      const m = a.length;
      let idx = -1;
      for (let i = 0; i < m; i++) {
        const prev = (i - 1 + m) % m;
        const next = (i + 1) % m;
        if (a[i] <= a[prev] + 1e-6 && a[i] <= a[next] + 1e-6 && f[i] !== f[next]) {
          idx = i;
          break;
        }
      }
      if (idx === -1) {
        return {
          pass: false,
          detail: 'A smallest sector has matching creases on both sides — paper self-intersects.'
        };
      }
      const prev = (idx - 1 + m) % m;
      const next = (idx + 1) % m;
      a[prev] = a[prev] - a[idx] + a[next];
      const rem = [idx, next].sort((x, y) => y - x);
      rem.forEach((r) => {
        a.splice(r, 1);
        f.splice(r, 1);
      });
    }
    const flat = a.length === 2 && Math.abs(a[0] - a[1]) < 1.5 && f[0] === f[1];
    return flat
      ? { pass: true, detail: 'Valid crease crimping exists — layers stack without self-intersection.' }
      : { pass: false, detail: 'Remaining sectors cannot align flat without crossing.' };
  }

  function solveFoldedLayerHeights(angles, folds) {
    const n = angles.length;
    const x = [0];
    for (let k = 0; k < n; k++) {
      const dir = k % 2 === 0 ? 1 : -1;
      x.push(x[k] + dir * angles[k]);
    }
    const h = new Array(n).fill(-1);
    const used = new Array(n).fill(false);

    function validPartial(k) {
      if (k > 0) {
        const dir = k % 2 === 0 ? 1 : -1;
        const wantSign = (folds[k] === 'V' ? 1 : -1) * dir;
        if ((h[k] - h[k - 1]) * wantSign <= 0) return false;
      }
      if (k === n - 1) {
        const wantSign = folds[0] === 'V' ? 1 : -1;
        if ((h[0] - h[n - 1]) * wantSign <= 0) return false;
      }
      return true;
    }

    function validAll() {
      for (let j = 0; j < n; j++) {
        const prev = (j - 1 + n) % n;
        const lo = Math.min(h[prev], h[j]), hi = Math.max(h[prev], h[j]);
        const xj = x[j];
        for (let m = 0; m < n; m++) {
          if (m === prev || m === j) continue;
          const xmin = Math.min(x[m], x[m + 1]), xmax = Math.max(x[m], x[m + 1]);
          if (xmin < xj - 1e-4 && xmax > xj + 1e-4 && h[m] > lo && h[m] < hi) return false;
          const mPrev = (m - 1 + n) % n;
          if (Math.abs(x[m] - xj) < 1e-4 && m !== j) {
            const mlo = Math.min(h[mPrev], h[m]), mhi = Math.max(h[mPrev], h[m]);
            if ((lo < mlo && mlo < hi && hi < mhi) || (mlo < lo && lo < mhi && mhi < hi)) return false;
          }
        }
      }
      return true;
    }

    function search(k) {
      if (k === n) return validAll();
      for (let slot = 0; slot < n; slot++) {
        if (used[slot]) continue;
        h[k] = slot;
        if (validPartial(k)) {
          used[slot] = true;
          if (search(k + 1)) return true;
          used[slot] = false;
        }
      }
      h[k] = -1;
      return false;
    }

    if (!search(0)) return null;
    return { x, h };
  }

  function initVertexLab() {
    const s1 = document.getElementById('og-v-theta1');
    const s2 = document.getElementById('og-v-theta2');
    const s3 = document.getElementById('og-v-theta3');
    const s4 = document.getElementById('og-v-theta4');
    const s5 = document.getElementById('og-v-theta5');
    if (!s1 || !s2 || !s3) return;

    function syncDegreeUI() {
      const deg6 = vertexState.degree === 6;
      const deg4Btn = document.getElementById('og-v-deg4');
      const deg6Btn = document.getElementById('og-v-deg6');
      if (deg4Btn) { deg4Btn.classList.toggle('active', !deg6); deg4Btn.setAttribute('aria-pressed', String(!deg6)); }
      if (deg6Btn) { deg6Btn.classList.toggle('active', deg6); deg6Btn.setAttribute('aria-pressed', String(deg6)); }

      const r4 = document.getElementById('og-v-row4');
      const r5 = document.getElementById('og-v-row5');
      const t5 = document.getElementById('og-v-toggle5');
      const t6 = document.getElementById('og-v-toggle6');
      if (r4) r4.hidden = !deg6;
      if (r5) r5.hidden = !deg6;
      if (t5) t5.hidden = !deg6;
      if (t6) t6.hidden = !deg6;

      const remLabel = document.getElementById('og-v-rem-label');
      if (remLabel) remLabel.innerHTML = deg6 ? 'Sector &theta;<sub>6</sub> (Calculated remainder):' : 'Sector &theta;<sub>4</sub> (Calculated remainder):';
      const kLabel = document.getElementById('og-k-label');
      if (kLabel) kLabel.innerHTML = deg6
        ? 'Kawasaki (&theta;<sub>1</sub>+&theta;<sub>3</sub>+&theta;<sub>5</sub> = 180°):'
        : 'Kawasaki (&theta;<sub>1</sub>+&theta;<sub>3</sub> = &theta;<sub>2</sub>+&theta;<sub>4</sub> = 180°):';
    }

    function setDegree(deg) {
      if (vertexState.degree === deg) return;
      vertexState.degree = deg;
      if (deg === 6) {
        s1.value = 60; s2.value = 60; s3.value = 60;
        if (s4) s4.value = 60;
        if (s5) s5.value = 60;
        vertexState.folds = ['M', 'M', 'V', 'M', 'V', 'M'];
      } else {
        s1.value = 60; s2.value = 120; s3.value = 120;
        vertexState.folds = ['M', 'M', 'M', 'V'];
      }
      syncDegreeUI();
      handleSliders();
    }

    function handleSliders() {
      const deg = vertexState.degree;
      const sliders = deg === 6 ? [s1, s2, s3, s4, s5] : [s1, s2, s3];
      const minRem = 15;
      let sum = 0;
      const vals = [];
      sliders.forEach((sl, idx) => {
        const remainingSliders = sliders.length - idx - 1;
        const maxAllowed = 360 - sum - minRem * (remainingSliders + 1);
        const clamped = Math.max(15, Math.min(Number(sl.value), maxAllowed));
        sl.value = clamped;
        vals.push(clamped);
        sum += clamped;
      });
      const rem = 360 - sum;
      vertexState.angles = [...vals, rem];

      document.getElementById('og-v-out1').textContent = `${vals[0]}°`;
      document.getElementById('og-v-out2').textContent = `${vals[1]}°`;
      document.getElementById('og-v-out3').textContent = `${vals[2]}°`;
      if (deg === 6) {
        const o4s = document.getElementById('og-v-out4-slider');
        const o5s = document.getElementById('og-v-out5-slider');
        if (o4s) o4s.textContent = `${vals[3]}°`;
        if (o5s) o5s.textContent = `${vals[4]}°`;
      }
      document.getElementById('og-v-out4').textContent = `${rem.toFixed(0)}°`;

      vertexState.folds.forEach((fold, index) => {
        const button = document.getElementById(`og-v-toggle${index + 1}`);
        if (!button) return;
        button.textContent = `Crease ${index + 1}: ${fold}`;
        button.classList.toggle('primary', fold === 'M');
        button.setAttribute('aria-pressed', fold === 'M');
      });
      renderVertexAnalyzer();
    }

    [s1, s2, s3, s4, s5].forEach((sl) => sl && sl.addEventListener('input', handleSliders));

    ['1', '2', '3', '4', '5', '6'].forEach((id, idx) => {
      const toggle = document.getElementById(`og-v-toggle${id}`);
      if (toggle) {
        toggle.addEventListener('click', () => {
          if (idx >= vertexState.degree) return;
          vertexState.folds[idx] = vertexState.folds[idx] === 'M' ? 'V' : 'M';
          toggle.textContent = `Crease ${idx + 1}: ${vertexState.folds[idx]}`;
          toggle.setAttribute('aria-pressed', vertexState.folds[idx] === 'M');
          toggle.classList.toggle('primary', vertexState.folds[idx] === 'M');
          renderVertexAnalyzer();
        });
      }
    });

    const deg4Btn = document.getElementById('og-v-deg4');
    const deg6Btn = document.getElementById('og-v-deg6');
    if (deg4Btn) deg4Btn.addEventListener('click', () => setDegree(4));
    if (deg6Btn) deg6Btn.addEventListener('click', () => setDegree(6));

    const btnValid = document.getElementById('og-v-preset-valid');
    const btnWaterbomb = document.getElementById('og-v-preset-wb');
    const btnBlbFail = document.getElementById('og-v-preset-blb-fail');
    const btnDeg6 = document.getElementById('og-v-preset-deg6');
    const btnInvalid = document.getElementById('og-v-preset-invalid');

    if (btnValid) {
      btnValid.addEventListener('click', () => {
        vertexState.degree = 4; syncDegreeUI();
        s1.value = 60; s2.value = 120; s3.value = 120;
        vertexState.folds = ['M', 'M', 'M', 'V'];
        handleSliders();
      });
    }
    if (btnWaterbomb) {
      btnWaterbomb.addEventListener('click', () => {
        vertexState.degree = 4; syncDegreeUI();
        s1.value = 90; s2.value = 90; s3.value = 90;
        vertexState.folds = ['M', 'M', 'M', 'V'];
        handleSliders();
      });
    }
    if (btnBlbFail) {
      btnBlbFail.addEventListener('click', () => {
        vertexState.degree = 4; syncDegreeUI();
        s1.value = 50; s2.value = 120; s3.value = 130;
        vertexState.folds = ['M', 'M', 'M', 'V'];
        handleSliders();
      });
    }
    if (btnDeg6) {
      btnDeg6.addEventListener('click', () => {
        vertexState.degree = 6; syncDegreeUI();
        s1.value = 60; s2.value = 60; s3.value = 60;
        if (s4) s4.value = 60;
        if (s5) s5.value = 60;
        vertexState.folds = ['M', 'M', 'V', 'M', 'V', 'M'];
        handleSliders();
      });
    }
    if (btnInvalid) {
      btnInvalid.addEventListener('click', () => {
        vertexState.degree = 4; syncDegreeUI();
        s1.value = 45; s2.value = 85; s3.value = 140;
        vertexState.folds = ['M', 'M', 'V', 'V'];
        handleSliders();
      });
    }

    syncDegreeUI();
    handleSliders();
  }

  function renderVertexFoldPreview(angles, folds, maekawaPass, kawasakiPass, blb) {
    const wrap = document.getElementById('og-vertex-fold-preview');
    if (!wrap) return;
    if (!kawasakiPass) {
      const odd = angles.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0);
      const gap = Math.abs(odd - 180);
      wrap.innerHTML = `<svg viewBox="0 0 280 74" width="100%" height="74" xmlns="http://www.w3.org/2000/svg">
        <rect width="280" height="74" rx="8" fill="#fef2f2" stroke="#fca5a5"/>
        <text x="140" y="30" font-family="sans-serif" font-size="11.5" font-weight="800" fill="#b91c1c" text-anchor="middle">Cannot close flat: 3D cone gap = ${gap.toFixed(0)}°</text>
        <text x="140" y="50" font-family="sans-serif" font-size="10.5" fill="#7f1d1d" text-anchor="middle">Adjust sector angles until odd &amp; even sums each equal 180°.</text>
      </svg>`;
      return;
    }
    if (!maekawaPass || !blb.pass) {
      wrap.innerHTML = `<svg viewBox="0 0 280 74" width="100%" height="74" xmlns="http://www.w3.org/2000/svg">
        <rect width="280" height="74" rx="8" fill="#fffbeb" stroke="#fcd34d"/>
        <text x="140" y="30" font-family="sans-serif" font-size="11.5" font-weight="800" fill="#b45309" text-anchor="middle">${!maekawaPass ? 'Layer twist: |M − V| ≠ 2' : 'Self-intersection: Big-Little-Big violated'}</text>
        <text x="140" y="50" font-family="sans-serif" font-size="10.5" fill="#92400e" text-anchor="middle">${!maekawaPass ? 'Paper ends face opposite directions instead of closing.' : 'Small sector trapped between two same-direction folds.'}</text>
      </svg>`;
      return;
    }

    const sol = solveFoldedLayerHeights(angles, folds);
    if (!sol) {
      wrap.innerHTML = `<p style="margin:0;font-size:.78rem;color:var(--og-text-muted);">Valid local vertex.</p>`;
      return;
    }
    const n = angles.length;
    const minX = Math.min(...sol.x), maxX = Math.max(...sol.x), span = Math.max(1, maxX - minX);
    const padX = 28, W = 280, H = 86;
    const mapX = (val) => padX + ((val - minX) / span) * (W - 2 * padX);
    const stepY = (H - 36) / Math.max(1, n - 1);
    const mapY = (slot) => H - 16 - slot * stepY;

    let d = `M ${mapX(sol.x[0]).toFixed(1)} ${mapY(sol.h[0]).toFixed(1)}`;
    for (let k = 0; k < n; k++) {
      const nextLayer = (k + 1) % n;
      const xEnd = mapX(sol.x[k + 1]);
      const yCurr = mapY(sol.h[k]);
      const yNext = mapY(sol.h[nextLayer]);
      d += ` L ${xEnd.toFixed(1)} ${yCurr.toFixed(1)}`;
      const bulge = k % 2 === 0 ? 10 : -10;
      const yMid = (yCurr + yNext) / 2;
      d += ` Q ${(xEnd + bulge).toFixed(1)} ${yMid.toFixed(1)} ${xEnd.toFixed(1)} ${yNext.toFixed(1)}`;
    }
    const dots = sol.x.slice(0, n).map((xv, j) => {
      const color = folds[j] === 'M' ? '#dc2626' : '#2563eb';
      const yj = mapY(sol.h[j]);
      return `<circle cx="${mapX(xv).toFixed(1)}" cy="${yj.toFixed(1)}" r="3.2" fill="${color}"/>`;
    }).join('');

    wrap.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${W}" height="${H}" rx="8" fill="#f8fafc" stroke="#cbd5e1"/>
      <text x="140" y="13" font-family="sans-serif" font-size="10" font-weight="700" fill="#166534" text-anchor="middle">Folded Cross-Section (${n} non-crossing layers)</text>
      <path d="${d}" fill="none" stroke="#92400e" stroke-width="2.4" stroke-linejoin="round"/>
      ${dots}
    </svg>`;
  }

  function renderVertexAnalyzer() {
    const angles = vertexState.angles;
    const folds = vertexState.folds;
    const n = vertexState.degree;

    const mCount = folds.filter((f) => f === 'M').length;
    const vCount = folds.filter((f) => f === 'V').length;
    const diff = Math.abs(mCount - vCount);
    const maekawaPass = diff === 2;

    const sumOdd = angles.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0);
    const sumEven = angles.filter((_, i) => i % 2 === 1).reduce((a, b) => a + b, 0);
    const kawasakiPass = Math.abs(sumOdd - 180) < 1.0 && Math.abs(sumEven - 180) < 1.0;

    const blb = checkBigLittleBig(angles, folds);
    const allPass = maekawaPass && kawasakiPass && blb.pass;

    const mValEl = document.getElementById('og-m-val');
    const mBadgeEl = document.getElementById('og-m-badge');
    const kValEl = document.getElementById('og-k-val');
    const kBadgeEl = document.getElementById('og-k-badge');
    const blbValEl = document.getElementById('og-blb-val');
    const blbBadgeEl = document.getElementById('og-blb-badge');
    const verdictEl = document.getElementById('og-v-verdict');

    if (mValEl) mValEl.textContent = `${mCount}M - ${vCount}V = diff ${diff}`;
    if (mBadgeEl) {
      mBadgeEl.className = maekawaPass ? 'og-badge-pass' : 'og-badge-fail';
      mBadgeEl.textContent = maekawaPass ? 'PASS (|M−V| = 2)' : 'FAIL (|M−V| ≠ 2)';
    }

    if (kValEl) kValEl.textContent = `Odd: ${sumOdd.toFixed(0)}° / Even: ${sumEven.toFixed(0)}°`;
    if (kBadgeEl) {
      kBadgeEl.className = kawasakiPass ? 'og-badge-pass' : 'og-badge-fail';
      kBadgeEl.textContent = kawasakiPass ? 'PASS (Sums = 180°)' : 'FAIL (Sums ≠ 180°)';
    }

    if (blbValEl) blbValEl.textContent = blb.detail;
    if (blbBadgeEl) {
      blbBadgeEl.className = blb.pass ? 'og-badge-pass' : 'og-badge-fail';
      blbBadgeEl.textContent = blb.pass ? 'PASS (No Clash)' : 'FAIL (Self-Intersects)';
    }

    if (verdictEl) {
      if (allPass) {
        verdictEl.className = 'og-badge-pass';
        verdictEl.textContent = '✓ FLAT-FOLDABLE VERTEX (All 3 local tests pass)';
      } else {
        verdictEl.className = 'og-badge-fail';
        verdictEl.textContent = '✕ CANNOT FOLD FLAT';
      }
    }

    renderVertexFoldPreview(angles, folds, maekawaPass, kawasakiPass, blb);

    const svgWrap = document.getElementById('og-vertex-svg-wrap');
    if (svgWrap) {
      const cx = 160, cy = 160, r = 130;
      const bounds = [0];
      for (let i = 0; i < n; i++) bounds.push(bounds[i] + (angles[i] * Math.PI) / 180);
      const pt = (a) => ({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
      const labelSubs = ['₁', '₂', '₃', '₄', '₅', '₆'];

      const sectorWedges = angles.map((span, i) => {
        const s = pt(bounds[i]);
        const e = pt(bounds[i + 1]);
        const largeArc = span > 180 ? 1 : 0;
        const fill = i % 2 === 0 ? 'rgba(37, 99, 235, 0.08)' : 'rgba(234, 88, 12, 0.08)';
        return `<path d="M ${cx} ${cy} L ${s.x} ${s.y} A ${r} ${r} 0 ${largeArc} 1 ${e.x} ${e.y} Z" fill="${fill}"/>`;
      }).join('');

      const sectorLabels = angles.map((span, i) => {
        const mid = (bounds[i] + bounds[i + 1]) / 2;
        const labelR = span < 35 ? 92 : 68;
        const lx = cx + labelR * Math.cos(mid);
        const ly = cy + labelR * Math.sin(mid);
        const color = i % 2 === 0 ? '#2563eb' : '#ea580c';
        return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" font-family="sans-serif" font-size="11" font-weight="700" fill="${color}" text-anchor="middle" dominant-baseline="middle">θ${labelSubs[i]}=${span.toFixed(0)}°</text>`;
      }).join('');

      const foldStyle = (f) => (f === 'M'
        ? 'stroke="#dc2626" stroke-width="3.5" stroke-dasharray="10 3 2 3"'
        : 'stroke="#2563eb" stroke-width="3.5" stroke-dasharray="8 5"');

      const creases = folds.map((f, i) => {
        const p = pt(bounds[i]);
        return `<line x1="${cx}" y1="${cy}" x2="${p.x}" y2="${p.y}" ${foldStyle(f)}/>`;
      }).join('');

      svgWrap.innerHTML = `
        <svg viewBox="0 0 320 320" width="100%" height="320" xmlns="http://www.w3.org/2000/svg">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2"/>
          ${sectorWedges}
          ${creases}
          <circle cx="${cx}" cy="${cy}" r="7" fill="#0f172a"/>
          ${sectorLabels}
        </svg>`;
    }
  }

  /* ══════════════════════════════════════════════════════════════════
     4. LAB 3: RIGID-PANEL MIURA-ORI SPACE SOLAR ARRAY SIMULATOR
     ══════════════════════════════════════════════════════════════════ */

  function initMiuraLab() {
    const slider = document.getElementById('og-miura-slider');
    const alphaSlider = document.getElementById('og-miura-alpha');
    const btn3d = document.getElementById('og-miura-view-3d');
    const btnTop = document.getElementById('og-miura-view-top');
    const canvas = document.getElementById('og-miura-canvas');
    if (!slider || !canvas) return;

    const ctx = canvas.getContext('2d');
    let is3dView = true;

    function drawMiura() {
      const ext = parseFloat(slider.value) / 100;
      const alphaDeg = parseFloat(alphaSlider?.value || 65);
      const alpha = (alphaDeg * Math.PI) / 180;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      // Exact rigid Miura-ori kinematics: dihedral fold elevation angle theta
      const theta = (1 - ext) * (alpha - 0.05);
      const cosXi = Math.min(0.9995, Math.cos(alpha) / Math.cos(theta));
      const sinXi = Math.sqrt(Math.max(0, 1 - cosXi * cosXi));

      const cols = 6;
      const rows = 4;
      const a = Math.min(34, w / 16);
      const b = a;

      const S = a * sinXi;
      const L = a * cosXi;
      const Y = b * Math.cos(theta);
      const Z = b * Math.sin(theta);

      // Build centered 3D vertex grid
      const pts = [];
      const cx0 = (cols * S) / 2;
      const cy0 = (rows * Y + L) / 2;
      const cz0 = Z / 2;

      const tiltX = is3dView ? 0.66 : 0;
      const tiltZ = is3dView ? -0.32 : 0;
      const cosX = Math.cos(tiltX), sinX = Math.sin(tiltX);
      const cosZ = Math.cos(tiltZ), sinZ = Math.sin(tiltZ);

      for (let r = 0; r <= rows; r++) {
        pts[r] = [];
        for (let c = 0; c <= cols; c++) {
          const x = c * S - cx0;
          const y = r * Y + (c % 2 === 1 ? L : 0) - cy0;
          const z = (r % 2 === 1 ? Z : 0) - cz0;
          // Rotate around Z then tilt around X
          const x1 = x * cosZ - y * sinZ;
          const y1 = x * sinZ + y * cosZ;
          const y2 = y1 * cosX - z * sinX;
          const z2 = y1 * sinX + z * cosX;
          pts[r][c] = { x: w / 2 + x1, y: h / 2 + y2, z: z2, wx: x, wy: y, wz: z };
        }
      }

      // Collect and depth-sort quads back-to-front
      const quads = [];
      const lightDir = { x: -0.45, y: -0.55, z: 0.7 };
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p00 = pts[r][c], p10 = pts[r][c + 1], p11 = pts[r + 1][c + 1], p01 = pts[r + 1][c];
          const ux = p10.wx - p00.wx, uy = p10.wy - p00.wy, uz = p10.wz - p00.wz;
          const vx = p01.wx - p00.wx, vy = p01.wy - p00.wy, vz = p01.wz - p00.wz;
          let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          const nl = Math.hypot(nx, ny, nz) || 1;
          nx /= nl; ny /= nl; nz /= nl;
          if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
          const lambert = Math.max(0.25, Math.min(1, 0.38 + 0.62 * Math.max(0, nx * lightDir.x + ny * lightDir.y + nz * lightDir.z)));
          const avgZ = (p00.z + p10.z + p11.z + p01.z) / 4;
          quads.push({ corners: [p00, p10, p11, p01], z: avgZ, shade: lambert, alt: (r + c) % 2 === 0 });
        }
      }
      quads.sort((q1, q2) => q1.z - q2.z);

      for (const q of quads) {
        ctx.beginPath();
        ctx.moveTo(q.corners[0].x, q.corners[0].y);
        ctx.lineTo(q.corners[1].x, q.corners[1].y);
        ctx.lineTo(q.corners[2].x, q.corners[2].y);
        ctx.lineTo(q.corners[3].x, q.corners[3].y);
        ctx.closePath();

        const base = q.alt ? [218, 165, 102] : [252, 243, 222];
        const rCol = Math.round(base[0] * q.shade);
        const gCol = Math.round(base[1] * q.shade);
        const bCol = Math.round(base[2] * q.shade);
        ctx.fillStyle = `rgb(${rCol},${gCol},${bCol})`;
        ctx.fill();
        ctx.strokeStyle = '#6f5942';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      const wRatio = S / (a * Math.sin(alpha));
      const hRatio = Math.cos(theta);
      const areaRatio = wRatio * hRatio;
      const nu = -(S * S) / Math.max(1e-4, L * L);

      const wEl = document.getElementById('og-miura-w');
      const hEl = document.getElementById('og-miura-h');
      const aEl = document.getElementById('og-miura-area');
      const nuEl = document.getElementById('og-miura-nu');
      const surfEl = document.getElementById('og-miura-surf');
      const extEl = document.getElementById('og-miura-ext');
      const alphaEl = document.getElementById('og-miura-alpha-val');

      if (wEl) wEl.textContent = `${(wRatio * 100).toFixed(0)}%`;
      if (hEl) hEl.textContent = `${(hRatio * 100).toFixed(0)}%`;
      if (aEl) aEl.textContent = `${(areaRatio * 100).toFixed(0)}%`;
      if (nuEl) nuEl.textContent = nu.toFixed(2);
      if (surfEl) surfEl.textContent = '100% (Rigid)';
      if (alphaEl) alphaEl.textContent = `${alphaDeg.toFixed(0)}°`;
      if (extEl) {
        const pct = Math.round(ext * 100);
        extEl.textContent = pct === 0 ? 'Stowed (0%)' : pct === 100 ? 'Fully deployed (100%)' : `${pct}% deployed`;
      }
    }

    slider.addEventListener('input', drawMiura);
    if (alphaSlider) alphaSlider.addEventListener('input', drawMiura);
    if (btn3d && btnTop) {
      btn3d.addEventListener('click', () => {
        is3dView = true;
        btn3d.classList.add('active'); btn3d.setAttribute('aria-pressed', 'true');
        btnTop.classList.remove('active'); btnTop.setAttribute('aria-pressed', 'false');
        drawMiura();
      });
      btnTop.addEventListener('click', () => {
        is3dView = false;
        btnTop.classList.add('active'); btnTop.setAttribute('aria-pressed', 'true');
        btn3d.classList.remove('active'); btn3d.setAttribute('aria-pressed', 'false');
        drawMiura();
      });
    }

    SimKit.canvas2d(canvas, { onResize: drawMiura });
  }

  /* ══════════════════════════════════════════════════════════════════
     5. PRACTICE QUIZ
     ══════════════════════════════════════════════════════════════════ */

  function initQuiz() {
    const cards = Array.from(document.querySelectorAll('.og-quiz-card'));
    const scoreEl = document.getElementById('og-quiz-score');
    const resetBtn = document.getElementById('og-quiz-reset');

    function updateScore() {
      if (!scoreEl) return;
      const solved = cards.filter((c) => c.dataset.solved === 'true').length;
      scoreEl.textContent = `Score: ${solved} of ${cards.length} correct`;
    }

    cards.forEach((card) => {
      const feedback = card.querySelector('.og-quiz-feedback');
      if (feedback) feedback.dataset.explain = feedback.innerHTML;
      card.dataset.solved = 'false';

      card.querySelectorAll('.og-quiz-opt').forEach((opt) => {
        opt.addEventListener('click', () => {
          if (card.dataset.solved === 'true') return;
          const isCorrect = opt.getAttribute('data-correct') === 'true';

          if (feedback) feedback.setAttribute('role', 'status');

          if (isCorrect) {
            card.querySelectorAll('.og-quiz-opt').forEach((b) => {
              b.classList.remove('wrong');
              b.disabled = true;
            });
            opt.classList.add('correct');
            card.dataset.solved = 'true';
            if (feedback) {
              feedback.innerHTML = feedback.dataset.explain || '';
              feedback.className = 'og-quiz-feedback visible correct';
            }
            updateScore();
          } else {
            opt.classList.add('wrong');
            if (feedback) {
              feedback.innerHTML = '<strong>Not quite.</strong> Review the lesson section above and try another option.';
              feedback.className = 'og-quiz-feedback visible wrong';
            }
          }
        });
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        cards.forEach((card) => {
          card.dataset.solved = 'false';
          card.querySelectorAll('.og-quiz-opt').forEach((b) => {
            b.classList.remove('correct', 'wrong');
            b.disabled = false;
          });
          const feedback = card.querySelector('.og-quiz-feedback');
          if (feedback) {
            feedback.innerHTML = feedback.dataset.explain || '';
            feedback.className = 'og-quiz-feedback';
          }
        });
        updateScore();
      });
    }

    updateScore();
  }

  /* ══════════════════════════════════════════════════════════════════
     6. NOTES AUTO-SAVE & DOWNLOAD
     ══════════════════════════════════════════════════════════════════ */

  function initNotes() {
    const area = document.getElementById('og-notes');
    const dlBtn = document.getElementById('og-download-notes');
    if (!area) return;

    // Load saved
    let saved;
    try { saved = localStorage.getItem('origami_lesson_notes'); } catch (_) {}
    if (saved) area.value = saved;

    area.addEventListener('input', () => {
      try {
        localStorage.setItem('origami_lesson_notes', area.value);
        document.getElementById('og-save-status').textContent = 'Notes saved on this device.';
      } catch (_) { document.getElementById('og-save-status').textContent = 'Storage unavailable. Download your notes to keep them.'; }
    });

    if (dlBtn) {
      dlBtn.addEventListener('click', () => {
        const text = `MR. SCANDRETT'S CLASSROOMOS · ORIGAMI LAB NOTES\nDate: ${new Date().toLocaleDateString()}\n\n` +
          `--- STUDENT NOTES ---\n${area.value || 'No notes recorded.'}\n\n` +
          `--- ORIGAMI LAWS REFERENCE CHEATSHEET ---\n` +
          `1. Maekawa's Theorem: |M - V| = 2 at every flat-foldable interior vertex.\n` +
          `2. Local tests do not prove a whole model or a chosen fold assignment folds flat. Kawasaki: Sum of alternating angles around vertex equals 180° (θ1 + θ3 = θ2 + θ4 = 180°).\n` +
          `3. Two-Colorability: Faces of any flat-foldable crease pattern are 2-colorable (bipartite).\n` +
          `4. Huzita-Hatori Axioms: 7 folding axioms; Axiom 6 solves cubic equations and trisects angles.\n` +
          `5. Miura-ori: Herringbone tessellation with negative Poisson's ratio (auxetic) used for space solar arrays.\n`;

        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'origami-lab-notes.txt';
        a.click();
        URL.revokeObjectURL(url);
      });
    }
  }

  /* ══════════════════════════════════════════════════════════════════
     BOOTSTRAP
     ══════════════════════════════════════════════════════════════════ */

  document.addEventListener('DOMContentLoaded', () => {
    initWorkbench();
    initAxiomLab();
    initVertexLab();
    initMiuraLab();
    initQuiz();
    initNotes();
  });

})();
