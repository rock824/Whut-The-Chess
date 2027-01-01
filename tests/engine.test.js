import assert from "node:assert/strict";
import { ChessGame, squareToIndex, indexToSquare, moveCode, bestMove, coachMove } from "../engine.js";

const game = new ChessGame();
assert.equal(game.moves().length, 20, "starting position has 20 legal moves");
assert.equal(indexToSquare(squareToIndex("e4")), "e4", "square conversion round-trips");
assert.ok(game.move("e2", "e4"), "e-pawn can move two squares");
assert.ok(game.move("e7", "e5"), "black can answer e5");
assert.ok(game.move("g1", "f3"), "knight develops legally");
assert.equal(game.move("f3", "f5"), null, "illegal knight move is rejected");

const castle = new ChessGame("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
assert.ok(castle.move("e1", "g1")?.castle, "white can castle kingside");
assert.equal(castle.board[squareToIndex("f1")], "R", "rook moves during castling");

const ep = new ChessGame();
ep.move("e2", "e4"); ep.move("a7", "a6"); ep.move("e4", "e5"); ep.move("d7", "d5");
assert.ok(ep.move("e5", "d6")?.enPassant, "en passant is legal immediately");
assert.equal(ep.board[squareToIndex("d5")], null, "captured pawn is removed en passant");

const promotion = new ChessGame("7k/P7/8/8/8/8/8/7K w - - 0 1");
promotion.move("a7", "a8");
assert.equal(promotion.board[squareToIndex("a8")], "Q", "pawn promotes to a queen");

for (const [fen, from, to, symbols] of [
  ["7k/P7/8/8/8/8/8/7K w - - 0 1", "a7", "a8", "QRBN"],
  ["7k/8/8/8/8/8/1p6/R6K b - - 0 1", "b2", "a1", "qrbn"]
]) {
  const position = new ChessGame(fen);
  const original = position.snapshot();
  assert.deepEqual(position.moves(squareToIndex(from)).filter(m => m.to === squareToIndex(to))
    .map(m => m.promotion), [...symbols]);
  for (const piece of symbols) {
    assert.equal(position.move(from, to, piece.toUpperCase()).promotion, piece);
    assert.equal(position.board[squareToIndex(to)], piece);
    assert.ok(position.undo());
    assert.deepEqual(position.snapshot(), original);
  }
  assert.equal(position.move(from, to, "K"), null);
  assert.deepEqual(position.snapshot(), original);
}
// A queen on c8 would stalemate. A rook leaves a winning position.
const avoidStalemate = new ChessGame("8/k1P5/2K5/8/8/8/8/8 w - - 0 1");
assert.equal(bestMove(avoidStalemate, 2).promotion, "R");

const puzzlePositions = [
  ["7k/6pp/8/8/8/8/6PP/5RK1 w - - 0 1", "f1f8", "checkmate"],
  ["6k1/5ppp/8/8/8/8/6PP/3Q2K1 w - - 0 1", "d1d8", "checkmate"],
  ["7k/5K2/8/8/8/3B4/8/6R1 w - - 0 1", "g1g8", "checkmate"]
];
for (const [fen, code, expected] of puzzlePositions) {
  const position = new ChessGame(fen);
  const move = position.moves().find(candidate => moveCode(candidate) === code);
  assert.ok(move, `${code} is legal`);
  position.move(move.from, move.to);
  assert.equal(position.status().type, expected, `${code} produces ${expected}`);
}

const fork = new ChessGame("8/8/3q1k2/8/8/2N5/8/4K3 w - - 0 1");
assert.ok(fork.moves().some(move => moveCode(move) === "c3e4"), "knight fork move is legal");
fork.move("c3", "e4");
assert.ok(fork.inCheck("b"), "knight fork checks the king");
assert.equal(fork.board[squareToIndex("d6")], "q", "queen remains available to capture next");

const mateInOne = new ChessGame("7k/6pp/8/8/8/8/6PP/5RK1 w - - 0 1");
assert.equal(moveCode(bestMove(mateInOne, 2)), "f1f8", "coach finds forced mate");

assert.throws(() => new ChessGame("8/8/8/8/8/8/8/8 w"), /FEN/);
assert.equal(new ChessGame().move("i2", "a4"), null);
assert.equal(new ChessGame().move("e2", "e4", "Q"), null);
const bare = new ChessGame("4k3/8/8/8/8/8/8/4K3 w KQ - 0 1");
assert.equal(bare.status().type, "draw");
assert.equal(bare.move("e1","g1"), null);
const repeat = new ChessGame();
for (let i = 0; i < 2; i++) {
  for (const pair of ["g1f3","g8f6","f3g1","f6g8"]) assert.ok(repeat.move(pair.slice(0,2),pair.slice(2)));
}
assert.match(repeat.status().reason, /three times/);
assert.equal(bestMove(repeat), null);
repeat.undo();
assert.equal(repeat.status().over,false);
// The losing side can save the game by repeating instead of playing on.
const escape = new ChessGame("4k1n1/8/8/8/8/8/8/3QK1N1 w - - 0 1");
for (const code of ["g1f3","g8f6","f3g1","f6g8","g1f3","g8f6","f3g1"]) {
  assert.ok(escape.move(code.slice(0,2),code.slice(2)));
}
const originalHistory = structuredClone(escape.history);
const savingMove = bestMove(escape, 2);
assert.equal(moveCode(savingMove), "f6g8");
assert.match(escape.preview(savingMove).status().reason, /three times/);
assert.deepEqual(escape.history, originalHistory);
assert.equal(escape.status().over, false);

function perft(position, depth) {
  const moves = position.moves();
  if (depth === 1) return moves.length;
  return moves.reduce((sum, move) => {
    const next = position.clone();
    next.applyUnchecked(move);
    return sum + perft(next, depth - 1);
  }, 0);
}
assert.equal(perft(new ChessGame(),4),197281);
const blackMate = new ChessGame("5rk1/6pp/8/8/8/8/6PP/7K b - - 0 1");
for (const level of ["pet","pawnawan","knight","force","jedi"]) {
  const start = performance.now();
  for (const position of [blackMate, mateInOne, new ChessGame()]) {
    const before = position.snapshot();
    const choice = coachMove(position, level, () => .99);
    assert.ok(position.moves().some(m => moveCode(m) === moveCode(choice)));
    assert.deepEqual(position.snapshot(), before);
    if (position !== blackMate && position !== mateInOne) continue;
    if (!["pet","pawnawan"].includes(level)) {
      assert.equal(moveCode(choice), position === blackMate ? "f8f1" : "f1f8");
    }
  }
  const elapsed = performance.now() - start;
  console.log(level, Math.round(elapsed), "ms across three positions");
  assert.ok(elapsed < 5000, level + " exceeded search regression budget");
}
console.log("All chess engine tests passed.");
