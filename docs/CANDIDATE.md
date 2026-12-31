# Whit the Chess candidate verification

For local play, double-click the revision-named HTML file from dist or extract the complete ZIP and open index.html. Chrome blocks external JavaScript modules on file URLs. The disk version uses a generated classic script, system fonts, local progress and main-thread search. Account access and online sync require the hosted version. Browser storage for file URLs can vary by browser and path. Keep the same file location to resume games.

Run `npm run offline:refresh` after editing the game modules to regenerate local-game.js and the service worker revision. Candidate tests launch the folder and the standalone HTML directly in Chromium, verify the initial board, play an expert turn, reload, undo and reject network requests.

This branch is for internal QA. Passing automation does not authorize publication.

## Build and verify

Use Node 22 or 24 and a clean Git checkout. Run `npm ci`, `npx playwright install --with-deps chromium firefox webkit`, `npm test` and `npm run candidate`. The last command tests a staging copy of 19 public frontend files from HEAD and writes a revision-named HTML file, ZIP and SHA-256 sidecar under dist. Set CHESS_BROWSER to chrome or msedge for an installed browser. Leave it unset for the full matrix.

Serve the unpacked directory over HTTP. The build preserves config.js and its existing API URL. Automated tests block external traffic. Use a separate test API and synthetic accounts for manual profile and sync testing. The ZIP excludes backend, custom domain configuration and infrastructure files. Keep all likeness materials outside this checkout. The geometric knight is the public character. Review any future likeness distribution separately with the owner, including the risk of viewers saving displayed pixels.

## Offline play and practice

Use a secure origin or localhost. After an online visit the worker caches 16 exact static URLs in its installation directory. Account requests, links with query parameters and external fonts stay outside that cache. After changing a cached file run `npm run offline:refresh` and commit sw.js with the change. Close old game tabs to activate a waiting update.

Daily Mate rotates 14 positions at midnight UTC. Each day awards 15 XP once per progress record. Missed tactics remain due until solved, then return on a later date. Eleven badges track learning and match milestones. The browser clock and saves are player-controlled. Avoid using these rewards for prizes or competitive rankings.

Session recovery compares pending edits against the last known server timestamp. The updated API compares baseUpdatedAt inside the PostgreSQL write, including a null base for new saves. A stale write returns 409 and offers the current cloud save. Keep device retries against the revision shown. Keep cloud replaces the local progress. Concurrent edits to a single local slot across browser tabs are still unsupported. Older clients omitting the revision retain legacy overwrite behavior. Sign-out returns to the guest slot and retains progress in local browser storage for recovery. Use separate browser profiles on shared devices.

## Match and learning checks

The latest game resumes on the same browser in separate guest and account slots. New game replaces that slot. Match history stays local. Finishing counts once even after undo. Review compares the player's move with a two-ply suggestion. The percentage counts moves losing less than one pawn in that estimate. It is a teaching aid with a short search horizon.

Adaptive starts at Knight. Two consecutive wins or losses in adaptive games at the same tier adjust the next match one step within the five levels. Test fixed and mixed settings separately. Check the ten-result history, streak and win rate after reload. Browse the 248 tactics by theme and verify progress across levels.

See the [WVFS review](WVFS_AUDIT.md) for automated coverage and manual gates.

## Side, clock and game history

Open Next game settings, choose White or Black and start a new match. White moves first. Flip board changes the view independently. Keyboard navigation follows the displayed orientation. Lessons and puzzles keep their authored view. Existing local games default to White.

Untimed play is the default. Custom practice clocks allow 1–90 minutes per side with 0–60 seconds added per move. Reloading a timed match also restores its minutes and increment for the next game. Select Untimed to switch back. Timed matches start immediately, use the device clock and continue across backgrounding or reloading. Undo and live review are disabled for timed matches. Hints remain available. Background tabs can throttle the opponent. Timeout uses a material check for a bare king or a lone minor against a bare king. Rare positions that cannot lead to mate are not exhaustively adjudicated. Use these clocks for practice only.

Game history retains up to 20 finished games with moves in the current local slot, separate for guests and each account. Replaying or exporting a game does not replace the active match. Save all (.pgn) exports the current library with generic player names, recorded dates and available time controls. Clear history asks for confirmation and removes local replays and drills for the active player. This leaves the current board and its move log, progress, other players and previously downloaded files intact. Start a new game to replace the current board. Clearing only the visible move log leaves the game and history intact. Browser storage is local and may be cleared or unavailable. Use separate browser profiles on shared devices.

Coach Whit uses the largest estimated loss of at least a pawn in each game to select one practice position. The most common theme with an unfinished drill gets priority. Compare your move to the two-ply suggestion and review the line. Drills award no XP. Win counts by color and timed wins start with this version.

## Review and export

Select Review moves. When Coach Whit chooses a different move, preview it and step through a possible response. Back, Next and the slider return to the original timeline. Download game exports the full live match in PGN even from a preview. Player names are generic. The file stays on the device unless shared.

Force of Nature and Jedi Mustard search in a module worker. Undo, restart, account changes and difficulty changes cancel pending searches. Worker errors or timeouts fall back to the same engine on the main thread. Test these paths offline and monitor responsiveness on older hardware.

## Artwork and sound review

Whit Originals uses inline vector silhouettes. Existing saved themes stay selected. Check piece recognition and board travel in both themes, plus the text pieces in forced colors. Verify the Coach Whit reaction preview, reduced motion and dismissal on a small screen.

The eight effects are synthesized on the device. Spoken cheers are opt-in and require a local English voice. Test the volume slider, mute during playback, and overlapping captures on headphones and device speakers. Automated peak checks do not measure perceived loudness.

## Acceptance and rollback

- Require PR Validation with the PostgreSQL API suite, restore rehearsal and two-session test, and Chess quality gate on the candidate commit. Review the intentional API changes against main, preserve the existing rate limits and follow the [production checklist](PRODUCTION.md). Keep the draft open until sign-off.
- Check both themes, all piece styles, keyboard-only play, NVDA, VoiceOver, zoom, touch accuracy and motion comfort on real devices. Listen for audio overlap, delayed cues and mute behavior.
- Recruit five new learners and five returning players. Record first move time, unassisted lesson recall, puzzle retries, bot fairness and feedback on the coach. Collect no account credentials or personal images.
- The 100 KiB compressed web payload ceiling and five-second per-tier three-position test are regression limits. Mobile frame rate and difficulty ratings need separate measurements.
- Learning mode auto-adjudicates threefold repetition and the fifty-move threshold. Players choose a queen, rook, bishop or knight on promotion. Hints and fixed-depth search account for earlier occurrences of a position. Review moves is read-only and follows the current game, even if the visible move log is cleared.
- Verify licensing, privacy, account recovery, sync conflicts, capacity and restore procedures in staging. Retain the last approved frontend archive and compatible API revision. Roll back the frontend independently if a regression appears. Preserve the API rate limits.
