import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ChessGame, moveCode, START, squareToIndex } from "../engine.js";
import { strategies } from "../strategy-data.js";

const progressivePuzzles = [
  ["k7/pp6/8/8/8/8/PP6/2R3K1 w - - 0 1", "c1c8", "checkmate"],
  ["1k6/ppp5/8/8/8/8/PP6/4Q1K1 w - - 0 1", "e1e8", "checkmate"],
  ["7k/6pp/8/8/8/8/6PP/5QK1 w - - 0 1", "f1f8", "checkmate"],
  ["8/8/2q3k1/8/8/3N4/8/4K3 w - - 0 1", "d3e5", "check"]
];

for (const [fen, code, result] of progressivePuzzles) {
  const game = new ChessGame(fen);
  const move = game.moves().find(candidate => moveCode(candidate) === code);
  assert.ok(move, `${code} must be legal`);
  game.move(move.from, move.to);
  assert.equal(game.status().type, result, `${code} must produce ${result}`);
}

// Progress uses IDs 100 + the original lesson index.
const names = [
  "Italian Game",
  "Queen's Gambit",
  "Ruy Lopez",
  "London System",
  "Sicilian Defense",
  "King's Indian",
  "French Defense",
  "Caro-Kann Defense",
  "Scotch Game",
  "Vienna Game",
  "Knight Outpost",
  "Open-File Rook",
  "Passed Pawn",
  "Create a Pin",
  "King Opposition",
  "The Rule of the Square",
  "Queen Ladder Mate",
  "Promote the Pawn",
  "Four Knights Game",
  "Scandinavian Defense",
  "Pirc Defense",
  "Slav Defense",
  "English Opening",
  "King's Gambit",
  "Nimzo-Indian Defense",
  "Dutch Defense",
  "Rook on the Seventh",
  "The Skewer",
  "Discovered Attack",
  "Double the Rooks",
  "Create a Passed Pawn",
  "Improve the Worst Piece",
  "Use the Bishop Pair",
  "Queen and Knight Team",
  "Centralize the Queen",
  "Rook Checkmate",
  "Key Squares",
  "Outside Passed Pawn",
  "Triangulation",
  "Rook Behind the Pawn",
  "Protected Rook Pawn",
  "Knight Stops Promotion",
  "Cut Off the King",
  "Shoulder the King",
];
assert.deepEqual(strategies.map(s=>s.name), names);
const courses = strategies.filter(s=>s.category==="opening");
assert.equal(courses.length,18);
const cues = [...readFileSync(new URL("../strategy-data.js",import.meta.url),"utf8")
  .matchAll(/^  ([a-h][1-8][a-h][1-8][a-z]*): /gm)].map(m=>m[1]);
assert.equal(new Set(cues).size,cues.length,"Move explanations must have unique keys");
for (const type of ["middlegame","endgame"]) assert.equal(strategies.filter(s=>s.category===type).length,13);
const previous = [
  "e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 e1g1",
  "d2d4 d7d5 c2c4 e7e6 b1c3 g8f6",
  "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6",
  "d2d4 d7d5 g1f3 g8f6 c1f4 e7e6 e2e3",
  "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4",
  "d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6",
  "e2e4 e7e6 d2d4 d7d5 b1c3 g8f6",
  "e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4",
  "e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4",
  "e2e4 e7e5 b1c3 g8f6 f2f4",
  "e2e4 e7e5 g1f3 b8c6 b1c3 g8f6 f1b5",
  "e2e4 d7d5 e4d5 d8d5 b1c3 d5d8",
  "e2e4 d7d6 d2d4 g8f6 b1c3 g7g6",
  "d2d4 d7d5 c2c4 c7c6 g1f3 g8f6",
  "c2c4 e7e5 b1c3 g8f6 g2g3 d7d5 c4d5 f6d5",
  "e2e4 e7e5 f2f4 e5f4 g1f3",
  "d2d4 g8f6 c2c4 e7e6 b1c3 f8b4",
  "d2d4 f7f5 g2g3 g8f6 f1g2 g7g6",
];
let count=0, steps=0;
for (const strategy of strategies) {
  const {name,variations}=strategy;
  if (variations) {
    const original=previous[courses.indexOf(strategy)].split(" ");
    assert.deepEqual(variations[0].moves.slice(0,original.length),original,name);
    assert.ok(variations[0].moves.length>original.length);
    assert.equal(variations.length,2);
    assert.notDeepEqual(variations[0].moves,variations[1].moves);
    assert.notEqual(variations[0].label,variations[1].label);
    assert.ok(strategy.question && strategy.plan);
  } else assert.equal(strategy.steps.length,strategy.moves.length+1,name);
  for (const branch of variations || [strategy]) {
    const game = new ChessGame(strategy.startFen || START);
    assert.ok(!game.inCheck(game.turn==="w"?"b":"w"),name+" starts with opponent in check");
    if (variations) {
      assert.ok(branch.moves.length>=10 && branch.takeaway && branch.label,name);
      assert.equal(branch.notes.length,branch.moves.length);
      assert.ok(branch.notes.every(note=>note?.trim().length>12),name);
    }
    const initial=game.board.slice();
    for (const [i,code] of branch.moves.entries()) {
      assert.ok(!game.status().over,name+" continues after game over at "+code);
      if (variations) {
        const subject=branch.notes[i].match(/^The (pawn|knight|bishop|rook|queen|king) (?!on )/i);
        if(subject) {
          const expected={pawn:"p",knight:"n",bishop:"b",rook:"r",queen:"q",king:"k"};
          assert.equal(game.board[squareToIndex(code.slice(0,2))].toLowerCase(),expected[subject[1].toLowerCase()],name+" "+code);
        }
      }
      assert.ok(game.move(code.slice(0,2),code.slice(2)),name+" illegal move "+code);
      steps++;
    }
    if (["Queen Ladder Mate","Rook Checkmate","Queen and Knight Team"].includes(name))
      assert.equal(game.status().type,"checkmate",name);
    if(name==="Triangulation") {
      assert.deepEqual(game.board,initial);
      assert.equal(game.turn,"b");
    }
    for(const code of branch.moves) assert.ok(game.undo());
    assert.deepEqual(game.board,initial,name);
    count++;
  }
}
assert.equal(count,62);
console.log("Verified",strategies.length,"lesson IDs,",count,"lines and",steps,"guided moves.");
