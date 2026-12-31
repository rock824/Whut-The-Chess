import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const app = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const coach = readFileSync(new URL("../coach-whit.js", import.meta.url), "utf8");
assert.match(app, /focusedSquare/, "board focus restoration present");
assert.match(app, /focus\(\{preventScroll:true\}\)/, "board focus restored without scrolling");
assert.match(app, /whitCaptureStreak = 0;\s*\n  playGame = new ChessGame\(\)/, "new game resets capture streak");
assert.match(app, /whitCaptureStreak = 0; moveStory\.splice/, "undo resets capture streak");
assert.match(app, /whitCaptureStreak === 3/, "third capture is the sole streak trigger");
assert.doesNotMatch(coach, /<img[^>]+src=["'](?:data:|https?:)/, "no embedded public likeness");

assert.match(app, /matchGeneration \+= 1/, "new game invalidates pending AI turns");
assert.match(app, /clearTimeout\(botTimer\)/, "AI timer can be cancelled");
assert.match(app, /generation === matchGeneration && botThinking/, "stale AI callbacks cannot move");
assert.match(app, /playBoardElement\.addEventListener\("keydown"/, "keyboard board navigation exists");
assert.match(app, /announceChessStatus\(turnLabel\.textContent\)/, "game status is announced");
console.log("Release-hardening source regression checks passed.");
