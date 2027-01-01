import { ChessGame, indexToSquare, moveCode, bestMove, evaluate } from "./engine.js";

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

// Compare two legal continuations using the same two-ply horizon as the hint.
// Raw engine scores are from White's perspective. Never alter the live board or history.
function scoreLine(position, move) {
  let after = position.preview(move);
  const reply = bestMove(after, 1);
  if (reply) after = after.preview(reply);
  const result = after.status();
  const value = !result.over ? evaluate(after) :
    result.winner === "w" ? 100000 : result.winner === "b" ? -100000 : 0;
  return { value, reply };
}

export function analyzeTurn(game, ply) {
  const before = new ChessGame();
  before.restore(game.history[ply - 1]);
  before.history = game.history.slice(0, ply - 1);
  const played = (game.history[ply] ?? game).lastMove;
  const alternative = bestMove(before, 2);
  const actual = scoreLine(before, played);
  const best = notation(played) === notation(alternative) ? actual : scoreLine(before, alternative);
  const sign = before.turn === "w" ? 1 : -1;
  const loss = Math.max(0, sign * (best.value - actual.value));
  let reason;
  if (sign * actual.value === 100000) reason = "Checkmate. The king has no safe reply.";
  else if (sign * best.value === 100000) reason = "You had mate in one. Look for a check that covers every escape.";
  else if (sign * actual.value === -100000 && loss > 0) reason = "This allowed checkmate on the next move. Look for a way to protect your king.";
  else if (loss >= 100 && actual.reply?.captured) reason = "Your opponent could take material. Check which pieces would be left unprotected.";
  else if (loss >= 100 && alternative.captured) reason = "There was a stronger capture. Compare what each side can take back.";
  else if (loss >= 100) reason = "Another move scored better after a reply. Compare the threats and piece safety.";
  else reason = "This move held up well against the reply Coach Whit found.";
  const theme = sign * actual.value === -100000 ? "safety" : sign * best.value === 100000 ? "mate" : null;
  return { played, alternative, theme, reply:actual.reply, bestReply:best.reply, loss, reason, sound:loss < 100 };
}

export function nextTier(index, results) {
  const pair = results.slice(-2);
  if (pair.length !== 2 || pair.some(r => !r.adaptive || r.tier !== index)) return index;
  if (pair.every(r => r.outcome === "win")) return Math.min(tiers.length - 1, index + 1);
  if (pair.every(r => r.outcome === "loss")) return Math.max(0, index - 1);
  return index;
}

export function recordResult(previous, status, grades, tier, adaptive, side = "w", timed = false) {
  const stats = { win:0, loss:0, draw:0, streak:0, best:0, accurate:0, moves:0,
    tier:2, recent:[], ...previous };
  const outcome = !status.winner ? "draw" : status.winner === side ? "win" : "loss";
  const accurate = grades.filter(loss => loss < 100).length;
  const accuracy = grades.length ? Math.round(100 * accurate / grades.length) : 0;
  stats[outcome]++;
  if (outcome === "win") {
    const key = side === "w" ? "whiteWins" : "blackWins";
    stats[key] = (stats[key] || 0) + 1;
    if (timed) stats.timedWins = (stats.timedWins || 0) + 1;
  }
  stats.streak = outcome === "win" ? stats.streak + 1 : 0;
  stats.best = Math.max(stats.best, stats.streak);
  stats.moves += grades.length;
  stats.accurate += accurate;
  stats.recent = [...stats.recent, { outcome, accuracy, tier, adaptive }].slice(-10);
  if (adaptive) stats.tier = nextTier(tier, stats.recent);
  return stats;
}

export function algebraic(game, move) {
  const target = indexToSquare(move.to);
  const origin = indexToSquare(move.from);
  const piece = move.piece.toUpperCase();
  if (move.castle) return move.castle === "king" ? "O-O" : "O-O-O";
  let prefix = "";
  if (piece === "P") {
    if (move.captured) prefix = origin[0];
  } else {
    prefix = piece;
    const rivals = game.moves().filter(m => m.piece === move.piece &&
      m.to === move.to && m.from !== move.from).map(m => indexToSquare(m.from));
    if (rivals.length) {
      if (rivals.every(square => square[0] !== origin[0])) prefix += origin[0];
      else if (rivals.every(square => square[1] !== origin[1])) prefix += origin[1];
      else prefix += origin;
    }
  }
  return prefix + (move.captured ? "x" : "") + target +
    (move.promotion ? "=" + move.promotion.toUpperCase() : "");
}

// Only standard-start matches are played here. Keep account and device details out.
export function exportPGN(game, side = "w", status = game.status(), details = {}) {
  const result = !status.over ? "*" : !status.winner ? "1/2-1/2" :
    status.winner === "w" ? "1-0" : "0-1";
  const tags = { Event:"Whit the Chess", Site:"?", Date:"????.??.??", Round:"?",
    White:side === "w" ? "Player" : "Coach Whit", Black:side === "b" ? "Player" : "Coach Whit", Result:result };
  if (typeof details.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(details.date))
    tags.Date = details.date.replaceAll("-",".");
  const control = details.control;
  if (control && makeClock(control.minutes,control.bonus))
    tags.TimeControl = control.minutes * 60 + "+" + control.bonus;
  if (status.type === "timeout") tags.Termination = "time forfeit";
  const headers = Object.entries(tags).map(([k,v]) => '[' + k + ' "' + v + '"]').join("\n");
  const replay = new ChessGame();
  const moves = [];
  for (const move of line(game)) {
    if (replay.turn === "w") moves.push(replay.fullmove + ".");
    const text = algebraic(replay, move);
    replay.move(move.from, move.to, move.promotion);
    moves.push(text + (replay.inCheck() ? (replay.moves().length ? "+" : "#") : ""));
  }
  moves.push(result);
  const rows = [""];
  for (const token of moves) {
    if (rows.at(-1).length + token.length >= 80) rows.push("");
    const i = rows.length - 1;
    rows[i] += (rows[i] ? " " : "") + token;
  }
  return headers + "\n\n" + rows.join("\n") + "\n\n";
}

export function makeClock(minutes, bonus, now = Date.now()) {
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 90 ||
      !Number.isInteger(bonus) || bonus < 0 || bonus > 60) return null;
  return {minutes, bonus, w:minutes*60000, b:minutes*60000, since:now};
}

export function remaining(clock, side, now = Date.now()) {
  return Math.max(0, clock[side] - Math.max(0,now - clock.since));
}

export function flagResult(game, side) {
  const opponent = side === "w" ? "b" : "w";
  const pieces = game.board.filter(p => p && p.toLowerCase() !== "k");
  const own = pieces.filter(p => (p === p.toUpperCase()) === (opponent === "w"));
  const bare = !own.length || (pieces.length === 1 && /^[bn]$/i.test(own[0]));
  return {over:true,type:"timeout",winner:bare ? null : opponent,
    reason:bare ? "Time ran out. The opponent lacks mating material." : "Time ran out."};
}
