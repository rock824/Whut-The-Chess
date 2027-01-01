# Whitplex Visual Fidelity Standard review

Whit the Chess · internal release candidate · Strategy Lab revision

**Decision — keep the PR in draft.** The automated checks below passed locally. This review uses the project's game and release requirements. No versioned WVFS scoring rubric was found in the repository. Human sign-off remains open.

## Visual and interaction review

| Area | Evidence and disposition |
| --- | --- |
| Composition | Chrome 159, 320, 375, 560, 768, 820, 901, 1024, 1200 and 1440 CSS pixels wide at 900 high. Play, Learn, Strategy and Challenges in both themes passed 72 document width and board geometry checks. |
| Identity | Screenshot review retained purple and cream squares, gold accents, outlined pieces and the original knight. The coach and statistics stack below play on narrow screens. Challenges requires vertical scrolling at 320 px. Check one-handed reach on phones. |
| Hierarchy and readability | Corrected text contrast across cards, menus and profile states, including completed dark missions. Corrected the brand name and separated decorative coordinates from spoken square labels. Coach announcements now cover the message alone. |
| Accessibility | axe-core 4.14.1 found no violations in 39 scans with WCAG 2 A/AA, 2.1 A/AA and 2.2 AA tags. Sixteen endpoint layouts plus eight Queen’s Gambit positions across widths and themes, controls, selection, review, coach, profile and ten 320 × 640 states covering two practice line steps, game setup, Black with a clock, victory, history, clear-history confirmation, a personal drill and two guided practice screens. The profile now cycles keyboard focus, closes with Escape and restores focus to its launcher. Incomplete results included contrast, prohibited ARIA attributes and visible label matching. Manually check those, focus order, zoom, announcements and touch targets with assistive technology. |
| Feedback | Chrome smoke tests covered review, replay, a practice line, PGN download during preview and the delayed opponent move. The audit uses reduced motion. Check normal motion pacing, promotion, checkmate and interruption on physical devices. Eight effects passed peak, RMS and endpoint checks at 44.1 and 48 kHz. Listen on phone speakers and headphones for balance and fatigue. |
| Learning | 44 stable lesson IDs cover 36 opening lines, 13 middlegames and 13 endgames. The curriculum suite checks all 498 moves, position restoration and terminal states. Retained eight original tactics and checked 200 added mates and 40 knight forks against legal replies. Check difficulty ordering, clarity and repetition with learners. |
| Match play | Chrome covered the Black opening, rotation, keyboard direction, undo, resumed clocks, timeout, history and a personal drill. Check pressure, pacing and reach on a real phone, including returning from background. |
| Persistence | Chrome passed offline reload, pending coach reply, delayed sync, conflict recovery and duplicate result prevention. The fixture uses synthetic responses. Chrome also passed batch PGN export, cancellation and scoped history removal, and restored time controls on rematch. Verify real account isolation and concurrent sessions in staging. |
| Performance | Local headless Chrome, 40 successive positions, cycling five tiers with random source fixed at 0.42. P95 search times in tier order were 0.1, 0.1, 1.8, 9.4 and 126.6 ms. Twenty White move analyses had P95 10.8 ms. Ten 40-ply restores peaked at 2.4 ms. Before the worker change the strongest search reached 138.1 ms on the main thread. Chrome now runs both deep tiers in a worker when available. The offline expert reply, active cancellation and fallback were tested. The fallback can still block the UI. Profile on a lower-end phone before approving animation smoothness. |
| Coach and privacy | The release list includes the geometric mascot. No likeness material was added. Private cinematic footage remains outside the public project. Verify captions, skip, reduced motion and distribution rights before introducing any such footage. |

## Strategy Lab validation

The opening menu has 18 families. Each original line keeps its starting moves and adds a second selectable variation. The examples stop at a teaching position. The choice of continuation is illustrative. Compare the opening families with the [Lichess opening catalogue](https://github.com/lichess-org/chess-openings).

- In Queen’s Gambit Declined, step 7 shows Bg5 and step 8 shows ...Be7. In the Accepted line, step 9 shows Bxc4. Both examples end after Black’s sixth move. Back must restore the previous board, explanation and notation. Restart keeps the variation selected.
- Only the first completed variation in each family awards 25 XP. The 44 original lesson IDs still map to the same names. A local Chrome upgrade from the six-step example to the twelve-step example and back preserved credit, XP and an active guest match.
- The browser suite traverses all 62 lines including replay of the last step. The CI check in tests/strategy_validation.py uses chess 1.11.2 to compare the legality, algebraic notation and resulting piece placement after every move. It runs outside the game package.
- Ask learners to explain why the two bishops play different roles and to try the variation switch on a phone. Automated checks cannot assess understanding.

## First moves and tactical checks

The optional First moves with Whit guide covers the center, development, castling, defending f7 as Black and a checking knight fork. The browser suite checks a legal alternative, a keyboard retry and all five goals. A separate practice board keeps saved match and progress data unchanged. The guide is unavailable during a running timed game.

Run `npm run benchmark` to replay 20 unique mate-in-one solutions and 20 queen forks, including reflected positions with colors reversed. Each test uses a fixed random seed and verifies legal moves and unchanged input positions. The five levels in menu order solved 2, 5, 20, 20 and 20 mates and 1, 2, 4, 18 and 20 forks respectively. These figures describe a small tactical sample. Check skill progression with people in full games before assigning difficulty ratings.

## Reproduction and release gates

Run `npm ci`, `npm test`, `npm run test:browser`, `npm run candidate` and `npm run audit:wvfs`. See [candidate instructions](CANDIDATE.md) for browser setup. The audit defaults to installed Chrome. Set CHESS_ROOT to the unpacked ZIP for package checks. Archive dist/audit/report.json and the PNGs with the revision. The local fixture substitutes the account endpoint and blocks external traffic. Recheck production fonts and network failure behavior in staging.

Require passing PR workflows, verified package contents, physical iOS and Android checks, keyboard and screen reader review, learner playtests, staging account recovery and sync, rights and privacy review, and a tested rollback before publishing. Keep production unchanged pending those gates.
