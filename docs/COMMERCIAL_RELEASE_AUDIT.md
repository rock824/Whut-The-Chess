# Whit the Chess — Commercial Indie Release Audit (2026-12-30)

## Scope and evidence
Repository inspection of README, index.html, styles.css, app.js, engine.js, Coach Whit module and existing Node tests. No interactive browser playthrough, visual capture, profiling, audio listening, accessibility screen-reader test, production security assessment or real-player study was performed. This is a source-level audit, not a release certification. The product is a **2D web chess game**, not a 3D title: 3D meshes, PBR, environmental lighting, rigid-body physics, and camera controls are **not applicable**, rather than missing features.

## Release blockers / findings
| Priority | Finding | Evidence | Player impact | Effort | Risk |
|---|---|---|---|---|---|
| P0 | Coach Whit visuals are placeholder emoji, not the approved recognizable character; private likeness delivery unresolved | coach-whit.js and styles.css | Very high | High | High (privacy) |
| P0 | No demonstrated full end-to-end, mobile, screen-reader or regression browser pass | package.json tests only engine/curriculum | Very high | Medium | Medium |
| P1 | Re-rendering chessboard replaced focused button, breaking keyboard continuity | renderBoard in app.js | High | Low | Low — fixed in audit branch |
| P1 | Capture streak could persist across new games or undo, and fire on every capture after three | makePlayerMove/newGame/undo | Medium | Low | Low — fixed in audit branch |
| P1 | Multiple independent coaching surfaces compete for screen space, particularly on mobile | existing coach-panel + fixed whit-coach | High | Medium | Medium |
| P1 | Win/lose/draw UI and AI levels need calibrated fairness, analysis and real-player measurement | bestMove depth 1–3; randomized easy AI | High | High | Medium |
| P1 | Noninteractive animated scene placeholders may obscure board; reduced-motion and interruption controls need verification | coach-whit.js / styles.css | Medium | Medium | Low |
| P1 | Sound feedback exists, but music mix, mastering, latency, mute persistence and captions need listening tests | app.js | Medium | Medium | Low |
| P2 | XP for marking lessons complete does not by itself prove mastery | completeLesson handler | High | High | Medium |
| P2 | Board is DOM buttons with role=gridcell; grid keyboard semantics, focus management and spoken move feedback require assistive-technology test | renderBoard | High | Medium | Medium |
| P2 | No performance budget, measured frame times, bundle audit or device matrix | repository | Medium | Medium | Low |
| P2 | One large app.js combines UI, gameplay, persistence, lessons and effects | ~63KB app.js | Medium | High | Medium |
| P2 | Original visual direction is playful and coherent; icon-heavy generic placeholders undercut commercial finish | index.html, styles.css | Medium | Medium | Low |

## Professional implementation direction
- **Visual fidelity:** retain warm colorful 2D chess identity; improve hierarchy, piece readability, board states, responsive layout, coherent motion curves and scalable SVG or sprite art. Do not add gratuitous 3D.
- **Game feel:** animate move start/arrival, capture and check with short distinct timings, maintain immediate interaction, keep controls responsive during AI think time.
- **Camera/environment/physics:** not applicable to standard fixed 2D board. Focus instead on zoom, layout, responsive input and animation choreography.
- **AI:** test five difficulty tiers using fixed positions, blunder rate, mate recognition, response time and player-perceived fairness. Avoid promising Stockfish quality for current simple search.
- **Progression:** assess puzzle difficulty, mastery checks, XP exploit resistance, streak correctness, repeat practice and recoverable sync.
- **Sound:** original audio cues only, user mute honored, no sound on page load, test speech synthesis variability.
- **Accessibility:** WCAG 2.2 AA target; keyboard-only game flow, clear focus, live region for turn/check/mate, reduced motion, contrast and color-independent cues.
- **Security/privacy:** keep photos and generated likeness assets out of public repository; an authenticated asset endpoint does not prevent players from saving displayed pixels. Validate auth and progress API separately.
- **Code:** modularize carefully with characterization tests first, preserve chess rules and all existing modes.
- **Bugs/exploits:** test rapid new game during AI timeout, undo with pending AI, duplicate XP awards, invalid FEN, sync conflict and long games.

## Roadmap and gates
### Sprint 0 — release hardening (started)
Recovery branch `audit/whit-chess-release-hardening` created from `feature/coach-whit-academy`, preserving the original branch and production main. Fix keyboard focus continuity, capture-streak reset and repeated trigger. Add regression test coverage and run test suite. Gate: all existing engine and curriculum tests pass, no syntax errors.
### Sprint 1 — UX polish and accessibility
Merge coaching surfaces, introduce optional reaction controls, aria-live status and accessible chessboard keyboard semantics. Run browser tests at 320/375/768/1440 widths, keyboard and screen reader.
### Sprint 2 — game feel, art and audio
Produce original 2D piece feedback and private Coach Whit scene assets; prioritize 60fps motion on mid-range mobile, no animation during forced reduced motion. Human review for likeness and cinematic consistency.
### Sprint 3 — learning, AI and fairness
Mastery-gated lessons, hint quality checks, repeatable tactical difficulty benchmark and progressive puzzles. Measure playtesting outcomes.
### Sprint 4 — launch qualification
Performance and security review, accessibility audit, cross-browser test, production deployment checklist, telemetry, rollback and player feedback. Release only after human playtest sign-off.

## Human playtest requirements
At least 5 first-time learners and 5 returning chess players across desktop/mobile; measure time to first move, hint comprehension, perceived AI fairness, lesson completion without guessing, chessboard navigation, animation fatigue and whether the game feels distinct rather than AI-generated. This is a proposed test plan, not completed testing.
