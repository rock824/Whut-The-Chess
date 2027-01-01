"""Replay the shipped data independently, including special moves and check notation."""
import json
import subprocess

import chess


EXPORT = """
import { strategies } from './strategy-data.js';
import { ChessGame, START, moveCode } from './engine.js';
import { algebraic } from './match.js';
const result = [];
for (const lesson of strategies) {
  for (const line of lesson.variations || [lesson]) {
    const fen = lesson.startFen || START;
    const game = new ChessGame(fen);
    const moves = line.moves.map(code => {
      const move = game.moves().find(m => moveCode(m) === code);
      const san = algebraic(game,move);
      game.move(move.from,move.to,move.promotion);
      return [code+(move.promotion || "").toLowerCase(),
        san+(game.inCheck() ? game.moves().length ? "+" : "#" : ""),
        game.board.map(p=>p||".").join("")];
    });
    result.push([lesson.name,fen,moves]);
  }
}
console.log(JSON.stringify(result));
"""
lines = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", EXPORT]))
assert len(lines) == 62
count = 0
for name, fen, moves in lines:
    board = chess.Board(fen)
    assert board.is_valid(), (name, fen, board.status())
    for uci, san, expected in moves:
        assert not board.is_game_over(), (name, uci, board.outcome())
        move = board.parse_uci(uci)
        assert board.san(move) == san, (name, uci, board.san(move), san)
        board.push(move)
        actual = "".join(str(board.piece_at(i) or ".") for i in chess.SQUARES_180)
        assert actual == expected, (name, uci, board.fen())
        count += 1
print(f"Independent replay passed for {len(lines)} lines and {count} moves.")
