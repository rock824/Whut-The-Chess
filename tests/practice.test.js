import assert from "node:assert/strict";
import { ChessGame } from "../engine.js";
import { dailyPuzzle, dayNumber, isMate, finishDaily, recordPractice, dueReviews } from "../practice.js";

const seen = new Set();
for (let day = 0; day < 14; day++) {
  const { fen } = dailyPuzzle(day);
  const game = new ChessGame(fen);
  assert.equal(game.inCheck("b"), false, fen);
  assert.equal(game.inCheck("w"), false, fen);
  assert.ok(game.moves().some(move => isMate(game, move)), fen);
  assert.equal(game.history.length, 0);
  seen.add(fen);
}
assert.equal(seen.size,14);
assert.equal(dayNumber(Date.UTC(2027,0,1)) - dayNumber(Date.UTC(2026,11,31,23,59)), 1);
const skills = {};
assert.ok(finishDaily(skills,100));
assert.ok(!finishDaily(skills,100));
assert.ok(!finishDaily(skills,99));
assert.ok(finishDaily(skills,101));
assert.ok(finishDaily(skills,103));
assert.deepEqual(skills.daily,{last:103, streak:1, best:2});
const available = [{index:0},{index:1}];
recordPractice(skills,1,false,100);
recordPractice(skills,5,false,100);
assert.deepEqual(dueReviews(skills,available,100),[1]);
recordPractice(skills,1,true,100);
assert.deepEqual(dueReviews(skills,available,100),[]);
const restored = JSON.parse(JSON.stringify(skills));
assert.deepEqual(dueReviews(restored,available,101),[1]);
recordPractice(restored,1,true,101);
assert.deepEqual(dueReviews(restored,available,102),[]);
console.log("14 daily positions, UTC awards and review scheduling passed.");
