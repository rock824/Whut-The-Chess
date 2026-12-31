import { ChessGame, moveCode } from "./engine.js";

export const tiers = ["pet","pawnawan","knight","force","jedi"];
export const slotFor = owner => "whit:match:1:" + (owner ? "player:" + owner : "guest");
export const line = game => game.history.slice(1).map(entry => entry.lastMove)
  .concat(game.lastMove ? [game.lastMove] : []);
export const notation = move => moveCode(move) + (move.promotion || "").toLowerCase();

export function restoreMatch(data) {
  if (data?.version !== 1 || !Array.isArray(data.moves) || data.moves.length > 4096 ||
      !Array.isArray(data.credits) || data.credits.length > 20 ||
      !data.credits.every(key => typeof key === "string" && /^\d+:[a-h][1-8][a-h][1-8]$/.test(key)) ||
      ![...tiers,"adaptive"].includes(data.level)) throw Error("Invalid match");
  const game = new ChessGame();
  for (const code of data.moves) {
    if (typeof code !== "string" || !/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(code) ||
        game.status().over) throw Error("Invalid move sequence");
    const move = game.move(code.slice(0,2), code.slice(2,4), code[4] ?? null);
    if (!move || notation(move) !== code) throw Error("Illegal saved move");
  }
  return game;
}
