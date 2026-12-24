# Styling and UI/UX check-up

Written 2026-12-23 from a survey of the CSS, the existing audits, and 50 pages (10 main pages, 40 lessons) opened at
1440×900 and 390×844 in the Day theme. Companion to `docs/cleanup-plan.md`, which reorganizes files and changes nothing
students see. This plan is the opposite: it changes only what they see.

## Where the site stands

**Healthy, so this plan leaves it alone.** The accessibility and dark-theme baselines allow zero issues. The quick layout check
(31 pages × 9 sizes) and the contrast check (24 themes) pass, and none of the 50 pages scrolls sideways.

**What those checks can't see** is whether pages look like one site and whether a student knows what to press first.

| Finding | Evidence |
| --- | --- |
| Links with no style | 46 of 106 lessons checked show browser-default blue links. The shared CSS has no base link colour. |
| A choice that doesn't show | Practice Room: Daily mix, Scales and Chords all look selected. `main.css` paints every bare `button` solid blue. |
| The menu moves | On a 1440px screen "Lessons" sits at x = 728, 722, 331, 278 or 215 depending on the page. |
| Two site menus | World Quantum Day has its own Home / Lessons / Showcase bar under the real one. |
| Small print where it matters | Subject cards on the Lessons page use 10.5–11.2px for lesson counts. |
| Too many button looks | A typical lesson shows 15 differently styled buttons; Ocean Zones shows 46. The CSS has 929 button class names. |
| Too many sizes | A typical page uses 16 text sizes. The CSS has about 1,400 `font-size`, 430 `border-radius` and 2,400 `box-shadow` values. |
| Scale tokens unused | `--space-*` is used 36 times and `--radius*` 111 times, against 41,000 literal hex colours. |
| Late titles | In 5 of 50 pages on desktop, and 6 on phones, the lesson title is below the first screen (Jupiter: 1,748px down). |
| Empty space | Maglev Train's title card is 832px tall and mostly blank, because it stretches to match its neighbour. |
| Long pages | Learning Paths is 19 screens on desktop and 28 on a phone. |

**Measured on all 662 pages in phase 0** (`npm run audit:consistency`), which replaces the sampled figures above:

- 290 pages, all lessons, have browser-blue links.
- A typical page has 12 button looks and 16 text sizes. The most are 49 looks (Writing Evolution) and 30 sizes (Genesis, Exodus, Isaiah).
- "Lessons" sits in 27 different places in the header. 577 pages agree on x = 331.
- One page has a second site menu: Quantum Physics. World Quantum Day only forwards to it.
- One page has a choice that never shows: Practice Room. The home page and Climate Simulator are listed too, but only until their styles load.
- All 55 pages whose title starts below the first screen on a desktop have a sim above it, so none is just an oversized opening.
- Updates is 112 screens long.

Counts of CSS values are raw, so near-duplicates such as `8px` and `.5rem` count separately.

## Rules for every phase

1. **Fix the shared cause first,** then the pages that still differ. A lesson's own artwork and character stay.
2. **New shared rules use `:where()`,** so any lesson's own rule still wins, as `layout-guard.css` does.
3. **Compare before and after:** screenshots of the affected pages in Day, one dark theme and one skin, on phone and desktop.
4. **Existing baselines never go up.** Each new measure gets its own baseline that can only shrink.
5. **One kind of change per commit,** and each phase can ship alone.

| Phase | What students notice | Size | Risk | Needs |
| --- | --- | --- | --- | --- |
| 0 | Nothing | small | low | current branch landed |
| 1 | Broken-looking details are gone | small | low | 0 |
| 2 | Links and buttons behave the same everywhere | medium | **high** | 0 |
| 3 | Text is easier to read | medium | medium | 0 |
| 4 | The main pages are quicker to use | medium | medium | 1, 2 |
| 5 | Lessons open on the lesson | large | medium | 2, 3 |
| 6 | Controls explain themselves | medium | low | 2 |
| 7 | It holds up on real devices, and stays that way | small | low | the rest |

## Phase 0: Measure it, so it stays fixed

- [x] Land the uncommitted work on `iphone-hub-fixes-and-fake-book`. It touches the same shared CSS as phases 1 to 3.
- [x] Add `scripts/audit/audit-consistency.mjs`: per page, the default-blue links, button looks, text sizes, share of text under 12px,
      controls under 24px, position of the title, and position of the header menu.
- [x] Save `docs/consistency-baseline.json`, with a quick version that finishes in about a minute.
- [x] Teach `audit:density` to report "sim first" pages separately. Today it mixes them with pages that have an oversized opening.

**Done when:** every number in the table above can be reproduced for all lessons with one command.

## Phase 1: Fix what looks broken

- [x] Practice Room: make the chosen practice type the only one that looks chosen.
- [x] Quantum Physics: remove the second site menu.
- [x] Maglev Train: stop the title card stretching.
- [x] Practice Room: space out the worksheet link, "Session length" and the daily goal, which touch their neighbours.
- [x] Squishy Science Lab on phones: Full screen covers the end of the title.
- [x] Apps on phones: "Data Studio" is cut off at the edge of its row.
- [ ] Terminal skin: lesson text is white on pale panels in Day and black on dark ones in Night (seen on Pendulum).
      Fixed on branch `claude/agitated-edison-5bbc94`, not merged yet.
- [x] Check that the floating Music button never covers something you need to press.

**Done when:** each has a before and after screenshot, and `check:layout` passes.

## Phase 2: One set of links and buttons

The biggest gain for the least code, and the riskiest, because it reaches every page.

- [x] Give links inside `main` a base colour, hover and visited style from the theme tokens. This should clear most of the 46 lessons.
- [x] Stop `main.css` painting every bare `button` solid blue. List the pages that load it first, since some rely on it.
- [x] Define four button kinds (main action, ordinary, quiet, on/off choice) with every state: hover, pressed, selected, focused, disabled.
- [ ] Move the main pages and the shared lesson parts to them. (Done where buttons had no style of their own; the library reader, Bible,
      video and comics pages still have their own button classes.) Lessons follow when they're next edited, not all at once.
- [x] Put the header menu in the same place on every page.

**Done when:** no lesson has default-blue links, "Lessons" has one x position per screen size, and `check:button-themes`,
`check:skin-switching` and `a11y` pass.

## Phase 3: Easier reading

- [x] **Reading font:** lesson paragraphs, lists, callouts, captions, table cells and glossary words are in IBM Plex Sans (2026-12-23).
- [ ] Raise the smallest paragraphs (about 14px) towards 16px. Plex looks smaller than Chicago at the same size.
- [ ] Set one scale of about eight text sizes as tokens, and use it on the main pages and in the shared lesson CSS.
- [ ] Raise information text to at least 12px, starting with the Lessons page, Learning Paths, the K–Pg extinction lesson and the Godot lessons.
- [ ] Keep paragraphs to about 70 characters a line, with even line spacing. On phones, glossary words push their lines apart.
- [ ] Use the existing `--space-*` and `--radius-*` tokens in shared CSS, and drop near-duplicates there.

**Done when:** no main page has information text under 12px, and the typical page uses 10 text sizes or fewer.

## Phase 4: The main pages

Judge each by one question: can a student who has never been here do the main thing within one screen and two presses?

- [ ] **Home:** the ten shortcuts repeat the widgets below them. Make them clearly a jump row, or show fewer.
- [ ] **Lessons:** on phones, grades and devices fill most of the first screen. Fold devices into Options so subjects come up sooner.
- [ ] **Learning Paths:** show 21 compact cards that open, instead of 28 phone screens.
- [ ] **Apps:** two rows of icons, a search box, two menus and folders all compete. Choose one starting point.
- [ ] **Quizzes:** match the other pages' heading. Review the Class Quiz dated April 1, 2026.
- [ ] **All of them:** the same order (title, search, filters, content), and a helpful message when a search finds nothing.

**Done when:** five tasks (find a lesson by topic, resume one, open a book, start a quiz, play a project) each take two presses or fewer
from the right page, on a phone and a laptop.

## Phase 5: Lesson openings

- [ ] Go through the full "sim first" and "tall opening" lists from phase 0. Starting with the sim is fine, but the lesson's name must be on the first screen.
- [ ] Fix shared templates first: the planets (one template, several lessons), web design and the composer pages.
- [ ] Shorten long introductions to one short lede, as the project guide already asks.
- [ ] Bring the ten lessons with the most button looks closer to the shared set, starting with Ocean Zones and Numbers.
- [ ] Work subject by subject, one commit each.

**Done when:** every lesson shows its title on the first screen, on a phone and a laptop.

## Phase 6: Controls that explain themselves

- [ ] Every sim says what to do first, in one line beside the control.
- [ ] Every sim has Reset in the same place, and shows values with their units.
- [ ] Loading, empty and error states say what is happening and what to do next.
- [ ] Enlarge small controls: Seasons and the Heavens (72 under 24px), Photo Editing (46), Periodic Table (43), Apps (35).
      Where they are dense on purpose, like the periodic table, add another way in.
- [ ] Check motion: nothing moves for decoration under reduced motion.

**Done when:** a sample of 20 sims passes this list, and the count of small controls has only gone down.

## Phase 7: Real devices, then lock it in

- [ ] Check by hand on a real iPhone, an iPad, a Chromebook and the classroom projector. No script replaces this.
- [ ] Watch two or three students do the phase 4 tasks without help. Write down where they stop.
- [ ] Run the full layout, night, skin and print audits, split by section so they run side by side.
- [ ] Add the consistency check to deploy as a report first, then let it block once it has been quiet for a few weeks.
- [ ] Add the button kinds, text sizes and link rule to the project guide, in a few lines.

**Done when:** the students' sticking points are fixed or listed, and a new lesson can't add to the baseline.

## Not planned

- Rewriting 361 lesson stylesheets, or replacing 41,000 colours. Many are artwork, and the risk outweighs the gain.
- New themes, skins or backgrounds.
- Moving or splitting CSS files. That is phases 7 and 8 of the cleanup plan. Do phase 2 here before those.

## Not checked yet

Other themes and skins by eye, tablets, print, keyboard use, and the 591 lessons outside the sample (link colour was checked in 106, opening
height in all). Phase 0 covers most of this.
