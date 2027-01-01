// The reset follows the same UTC calendar as the existing visit streak.
export const dayNumber = (time = Date.now()) => Math.floor(time / 86400000);

const positions = [
  ["Back rank", "6k1/5ppp/8/8/8/8/6PP/2R3K1", "Can a rook reach the rank behind the pawn shield?"],
  ["Knight lock", "6rk/6pp/8/4N3/8/8/8/6K1", "The king is boxed in. Find a knight check that jumps over the wall."],
  ["King support", "7k/5K2/8/8/8/6Q1/8/8", "Bring the queen next to the king, where your own king can protect her."],
  ["Rook ladder", "7k/R7/8/1R6/8/8/8/6K1", "A rook on rank seven can cut off the escape route. Look for a check by its partner."],
  ["Bishop beam", "7k/5Kpp/8/8/8/8/8/B7", "The bishop needs a clear diagonal. Which defender can it take?"],
  ["Queen sweep", "k7/pp6/8/8/8/8/4Q3/6K1", "Start with checks along the back rank."],
  ["Corner guard", "7k/5K2/8/8/8/3B4/8/6R1", "The bishop guards the escape square. Put the rook where your king protects it."]
];

export function dailyPuzzle(day = dayNumber()) {
  const [name, placement, hint] = positions[day % positions.length];
  const mirrored = Math.floor(day / positions.length) % 2;
  const ranks = placement.split("/").map(rank => mirrored ? [...rank].reverse().join("") : rank);
  return { day, name, hint, fen: ranks.join("/") + " w - - 0 1", prompt: "White to move. Find checkmate in one." };
}

export function isMate(game, move) {
  return game.preview(move).status().type === "checkmate";
}

export function finishDaily(skills, day) {
  const last = skills.daily?.last;
  if (Number.isInteger(last) && day <= last) return false;
  const streak = last === day - 1 ? skills.daily.streak + 1 : 1;
  skills.daily = { last: day, streak, best: Math.max(skills.daily?.best || 0, streak) };
  return true;
}

export function recordPractice(skills, index, correct, day = dayNumber()) {
  const reviews = skills.reviews ??= {};
  if (!correct) reviews[index] = { due: day, retry: true };
  else if (reviews[index]?.due <= day) {
    if (reviews[index].retry) reviews[index] = { due: day + 1, retry: false };
    else delete reviews[index];
  }
}

export function dueReviews(skills, available, day = dayNumber()) {
  const reviews = skills.reviews || {};
  return available.map(item => item.index).filter(i => Number.isInteger(reviews[i]?.due) && reviews[i].due <= day)
    .sort((a, b) => reviews[a].due - reviews[b].due);
}
