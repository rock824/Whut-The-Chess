import assert from "node:assert/strict";
import { restoreMatch, notation, line, slotFor } from "../match.js";

const saved = {version:1, credits:[], level:"knight", moves:["e2e4","a7a6","e4e5","d7d5"]};
assert.notEqual(slotFor("guest"),slotFor(null));
const game = restoreMatch(saved);
assert.deepEqual(line(game).map(notation),saved.moves);
assert.ok(game.move("e5","d6").enPassant);
assert.ok(game.undo());
assert.deepEqual(game.snapshot(),restoreMatch(saved).snapshot());
for (const moves of [["a2a5"],["e2e4q"],["e2e4","e4e5"],["f2f3","e7e5","g2g4","d8h4","e2e4"]])
  assert.throws(() => restoreMatch({...saved,moves}));
const promoted = restoreMatch({...saved,moves:["h2h4","b8a6","h4h5","a8b8","h5h6","b8a8","h6g7","a8b8","g7h8n"]});
assert.equal(promoted.board[7],"N");
console.log("Guest isolation, legal replay, en passant, promotion and undo passed.");
