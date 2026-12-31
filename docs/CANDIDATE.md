# Whit the Chess candidate verification

This branch is for internal QA. Passing automation does not authorize publication.

## Build and verify

Use Node 22 or 24 and a clean Git checkout. Run `npm ci`, `npx playwright install --with-deps chromium firefox webkit`, `npm test` and `npm run candidate`. The last command tests a staging copy of nine frontend files from HEAD and writes a revision-named ZIP and SHA-256 sidecar under dist. Set CHESS_BROWSER to chrome or msedge for an installed browser. Leave it unset for the full matrix.

Serve the unpacked directory over HTTP. The build preserves config.js and its existing API URL. Automated tests block external traffic. Use a separate test API and synthetic accounts for manual profile and sync testing. The ZIP excludes backend, custom domain configuration and infrastructure files. Keep all likeness materials outside this checkout. The geometric knight is the public character. Review any future likeness distribution separately with the owner, including the risk of viewers saving displayed pixels.

## Acceptance and rollback

- Require PR Validation with the PostgreSQL API suite and Chess quality gate on the candidate commit. Confirm backend parity with main. Keep the draft open until sign-off.
- Check both themes, all piece styles, keyboard-only play, NVDA, VoiceOver, zoom, touch accuracy and motion comfort on real devices. Listen for audio overlap, delayed cues and mute behavior.
- Recruit five new learners and five returning players. Record first move time, unassisted lesson recall, puzzle retries, bot fairness and feedback on the coach. Collect no account credentials or personal images.
- The 100 KiB compressed payload ceiling and five-second per-tier three-position test are regression limits. Mobile frame rate and difficulty ratings need separate measurements.
- Learning mode auto-adjudicates threefold repetition and the fifty-move threshold. Players choose a queen, rook, bishop or knight on promotion. Hints and fixed-depth search account for earlier occurrences of a position. Review moves is read-only and follows the current game, even if the visible move log is cleared.
- Verify licensing, privacy, account recovery, sync conflicts, capacity and restore procedures in staging. Retain the last approved frontend archive and compatible API revision. Roll back the frontend independently if a regression appears. Preserve the API rate limits.
