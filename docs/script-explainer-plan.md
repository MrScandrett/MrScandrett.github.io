# Site-wide script explainer

Draft implementation plan · ClassroomOS

## Student experience

A student pauses over a symbol and learns what it does **here**, sees a worked example, and can predict what would change if they edited it. Keep the code readable and selectable with the explanation closed.

| Student points to | Explain the role | Demonstrate the consequence |
| --- | --- | --- |
| `*` in `SELECT * FROM inventory` | Requests every column | Replace it with `item` to see just names. The row count stays the same. |
| `*` in `COUNT(*)` | Includes every matching row | Four motors and twelve wheels occupy two rows. The count is 2. |
| `*` in `=C2*D2` | Multiplies two cells in the same row | 4 × $3.50 = $14. Change C2 to 5 and the result rises to $17.50. |
| `:` in `C2:C7` | Includes every cell between the endpoints | Highlight six cells. Moving the end to C6 removes one. |
| `:` in Python’s `if score >= 5:` | Introduces the conditional block | Highlight the indented lines. At 4 they are skipped. At 5 they run. |
| `.` in CSS `.note` | Matches a class | Highlight the elements with class="note". Removing the dot targets a tag named note. |

### Interaction contract

- Pause for 550 ms to preview. Cancel on a quick pass. Keep the card open while moving into it. Click or tap to pin. Another selection replaces it. Escape, close or outside tap dismisses it.
- Show the selected expression, one sentence explaining its role and a tiny worked example. Offer “What changes?” for a second example. Keep demonstrations separate from the student's work.
- One Tab stop per snippet. Left and right arrows move between tokens, Enter pins, Escape restores focus. Announce explanations once. Preserve copy, selection, line breaks, indentation and syntax colors.
- Use a viewport-aware card beside the code and a bottom panel on narrow screens. Mount inside the active fullscreen region. Support zoom, high contrast, reduced motion, printing and a saved “Code hints off” preference.

## Scope and discovery

A source scan found 194 of 599 lesson HTML files containing a pre or code tag and 126 containing a textarea. These sets overlap. Some are transcripts, output or answer fields. Dynamic examples also exist outside this count. Treat this as a discovery list.

Build a repeatable inventory of page, selector, language, renderer, existing help and eligibility. Classify read-only examples, generated examples, live editors and excluded content separately. Report unknowns and gaps by subject. Cover shared lesson viewers and standalone tools through their source components. Leave generated apps untouched.

## Architecture

1. **Loader.** Follow the formula engine’s source and build pattern. Add src/script-explainer/index.mjs to scripts/build/build-lesson-engines.mjs and register the output in assets/js/page-modules.js. Trigger only for eligible examples. Fetch the relevant language rules when a snippet approaches the viewport. Verify loader coverage on standalone tools.
2. **Discovery.** Start with explicit data-explain and data-language attributes and known viewer adapters. Later accept unambiguous language classes. Respect data-no-explain, skip formula-owned markup, controls, live logs, answers and editable content. Leave ambiguous text alone.
3. **Analysis.** Map source offsets to existing text nodes. Preserve highlighted spans and multiword clauses. Use language-aware tokenization for strings, comments and operators, then inspect the enclosing call, expression, statement and scope. Reuse an editor’s syntax tree when available. Use a narrow parser for supported snippets. Never guess a variable’s purpose from its spelling alone.
4. **Resolution.** Prefer a teacher-authored note for this occurrence, then a contextual language rule, then a verified general definition. If uncertain, show only known facts or leave the token plain. Return a source range, role, explanation, related ranges and example. Bind examples to the current row, filter or selection through a read-only lesson adapter. Label illustrative data separately.
5. **Presentation.** One shared accessible card and controller. Reuse the formula engine’s interaction conventions and theme tokens. Keep mathematical parsing separate. Provide mount, update and destroy methods. Cancel timers and dismiss stale cards when examples change. Observe only opted-in dynamic containers when a render hook is unavailable.
6. **Privacy and performance.** Use local rules and text-safe rendering. Never upload, execute or persist student code. Demonstrations use bounded calculations or authored traces. Cache static analysis by source and language, refresh live values on demand and avoid per-character listeners. Pages without eligible code should load no explainer bundle.

## Rollout and release gates

| Phase | Deliverable | Gate before expansion |
| --- | --- | --- |
| 1 · Data Lab | Extract the existing SQL and spreadsheet helper from assets/js/lessons/data-lab.js. Pass current data through an adapter. Replace the local tooltip once parity is verified. | All seven workflows pass. Test edited counts, empty filters, grouped totals, repeated keywords, multiple statements and each meaning of the star. |
| 2 · Python Foundations | Support highlighted spans, indentation, range, loops, comparisons and function calls. | Existing prediction activities still work. No answers exposed. Copy matches the original exactly. |
| 3 · Inside Classic Snake | Integrate assets/js/game-starter-viewer.js and preserve assets/examples/classic-snake/notes.json as line-level teaching context. Add JavaScript, HTML and CSS rules. | Switching files cancels pending help. Line notes and token cards cooperate. Running and copying examples still work. |
| 4 · Broader lessons | Enable reviewed HTML, CSS, JavaScript, Python, SQL and spreadsheet examples by subject. Queue shell, Arduino C++ and GDScript using inventory results. | Publish coverage by language and review ambiguous matches. Check unrelated math, music and prose pages for false positives. |
| 5 · Editors | Use native hover APIs where available. For plain textareas, provide a synchronized read-only explanation view. | Typing, selection, undo, keyboard shortcuts, composition and scrolling remain intact. |

## Verification and maintenance

- Add token fixtures and browser tests alongside tests/formula-explainer.test.mjs and tests/browser/formula-explainer-lessons.test.mjs. Include strings containing operators, comments, duplicate names, malformed code and missing context.
- Check desktop at 1280 × 720, tablet portrait and landscape, narrow phone, 200% zoom, keyboard-only navigation, touch, fullscreen, light and dark themes. Test near viewport edges and during rapid scrolling.
- Compare before and after load cost and interaction latency on a code-heavy page and a page without code. Confirm zero extra requests for the latter. Run creation-app, integrity, theme and accessibility checks.
- Each new language pack needs reviewed examples, exceptions and fixtures. Keep an opt-out per page and a loader switch for rollback. Expand only after pilot checks pass.

**First implementation milestone** — ship the shared controller and Data Lab adapter with regression tests. Validate a second language in Python Foundations before enabling automatic discovery across the site.
