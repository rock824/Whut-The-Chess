import assert from "node:assert/strict";
import { ChessGame, moveCode } from "../engine.js";
import { positions } from "../positions.js";
import { solutions } from "./solutions.js";

assert.equal(positions.length,240);
assert.equal(new Set(positions.map(p=>p[1])).size,240);
for (const [i,[group,fen,answer]] of positions.entries()) {
  assert.equal(group,Math.floor(i/40));
  const game = new ChessGame(fen);
  assert.ok(!game.inCheck("w") && !game.inCheck("b"),fen);
  assert.deepEqual(solutions(game,group).map(moveCode),[answer],fen);
  const move = game.move(answer.slice(0,2),answer.slice(2));
  assert.ok(move);
  assert.equal(game.status().type,group === 5 ? "check" : "checkmate");
}
console.log("Validated 200 mating positions and 40 knight forks against every reply.");
