// A knight fork must check and leave a legal queen capture after every reply.
export function solutions(game, type) {
  return game.moves().filter(move => {
    if (move.promotion || (type === 5 && move.piece.toUpperCase() !== "N")) return false;
    const next = game.preview(move);
    if (!next.inCheck()) return false;
    const replies = next.moves();
    if (type !== 5) return replies.length === 0;
    if (!replies.length || !next.pseudoMoves(move.to).some(m => m.captured?.toLowerCase() === "q")) return false;
    return replies.every(reply => next.preview(reply).moves(move.to).some(m => m.captured?.toLowerCase() === "q"));
  });
}
