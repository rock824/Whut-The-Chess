import { ChessGame, coachMove } from "./engine.js";

self.onmessage = ({data}) => {
  const game = new ChessGame();
  game.restore(data.position);
  // Repetition checks need the position keys, not the full undo stack.
  game.history = data.keys.map(positionKey => ({ positionKey }));
  self.postMessage(coachMove(game, data.level));
};
