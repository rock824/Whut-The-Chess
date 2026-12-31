import assert from "node:assert/strict";
import { ChessGame, coachMove, moveCode } from "../engine.js";
import { positions } from "../positions.js";
import { solutions } from "./solutions.js";
import { tiers } from "../match.js";

// Sample each mating theme twice and ten forks. Mirror ranks and swap colors.
const cases = [];
for (const [i,[group,board,answer]] of positions.entries()) {
  if (i % (group === 5 ? 4 : 20)) continue;
  const mirrored = board.split("/").reverse().join("/").replace(/[a-z]/gi,
    p => p === p.toLowerCase() ? p.toUpperCase() : p.toLowerCase());
  cases.push([board,answer,group], [mirrored+" b - - 0 1",answer.replace(/\d/g,n=>9-Number(n)),group]);
}
assert.equal(cases.length,40);
for (const [fen,answer,group] of cases) {
  assert.deepEqual(solutions(new ChessGame(fen),group).map(moveCode),[answer],fen);
}
for (const level of tiers) {
  let seed = 12345, mates = 0, forks = 0;
  const random = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 2**32);
  const times = [];
  for (const [fen,answer,group] of cases) {
    const game = new ChessGame(fen), snapshot = game.snapshot();
    const start = performance.now();
    const choice = coachMove(game,level,random);
    times.push(performance.now()-start);
    assert.deepEqual(game.snapshot(),snapshot);
    assert.equal(game.history.length,0);
    assert.ok(game.moves().some(m=>moveCode(m) === moveCode(choice)));
    if (moveCode(choice) === answer) {
      if (group === 5) forks++;
      else mates++;
    }
  }
  console.log(level,"mates",mates+"/20","forks",forks+"/20","p95",times.sort((a,b)=>a-b)[37].toFixed(1),"ms");
  if (["knight","force","jedi"].includes(level)) assert.equal(mates,20);
  if (level === "force") assert.ok(forks >= 18);
  if (level === "jedi") assert.equal(forks,20);
}
