import assert from "node:assert/strict";
import { makeClock, remaining, flagResult, exportPGN, analyzeTurn, nextTier, recordResult, restoreMatch, notation, line, slotFor } from "../match.js";

const saved = {version:1, credits:[], level:"knight", moves:["e2e4","a7a6","e4e5","d7d5"]};
assert.notEqual(slotFor("guest"),slotFor(null));
const game = restoreMatch(saved);
assert.deepEqual(line(game).map(notation),saved.moves);
assert.ok(game.move("e5","d6").enPassant);
assert.ok(game.undo());
assert.deepEqual(game.snapshot(),restoreMatch(saved).snapshot());
for (const moves of [["a2a5"],["e2e4q"],["e2e4","e4e5"],["f2f3","e7e5","g2g4","d8h4","e2e4"]])
  assert.throws(() => restoreMatch({...saved,moves}));
const promoted = restoreMatch({...saved,moves:["h2h4","b8a6","h4h5","a8b8","h5h6","b8a8","h6g7","a8b8","g7h8n"]});
assert.equal(promoted.board[7],"N");
console.log("Guest isolation, legal replay, en passant, promotion and undo passed.");

const mate = restoreMatch({...saved,moves:["f2f3","e7e5","g2g4","d8h4"]});
assert.match(analyzeTurn(mate,4).reason,/Checkmate/);
assert.equal(recordResult(null,mate.status(),[0],1,false,"b").win,1);
assert.match(exportPGN(mate,"b"),/Black "Player"/);
const note = analyzeTurn(mate,3);
assert.equal(notation(note.reply),"d8h4");
assert.ok(!note.sound);
assert.notEqual(notation(note.alternative),"g2g4");
assert.equal(mate.status().type,"checkmate");
let stats = recordResult(null,mate.status(),[0,note.loss],2,true);
assert.equal(stats.recent[0].accuracy,50);
stats = recordResult(stats,mate.status(),[0,0],2,true);
assert.equal(stats.tier,1);
assert.equal(nextTier(1,stats.recent),1);
const win = {winner:"w"};
for(let i=0;i<14;i++) stats=recordResult(stats,win,[0],stats.tier,true);
assert.equal(stats.tier,4);
assert.equal(stats.best,14);
assert.equal(stats.recent.length,10);
assert.equal(recordResult(stats,win,[0],0,false).tier,4);
console.log("Analysis, results, trend length and adaptive thresholds passed.");

assert.match(exportPGN(mate), /1\. f3 e5 2\. g4 Qh4# 0-1/);
assert.match(exportPGN(promoted), /hxg7 Rb8 5\. gxh8=N \*/);
const epGame = restoreMatch({...saved,moves:[...saved.moves,"e5d6"]});
assert.match(exportPGN(epGame), /3\. exd6 \*/);
const knights = restoreMatch({...saved,moves:["g1f3","b8c6","d2d3","e7e5","b1d2"]});
assert.match(exportPGN(knights), /3\. Nbd2 \*/);
const draw = restoreMatch({...saved,moves:Array(2).fill(["g1f3","g8f6","f3g1","f6g8"]).flat()});
assert.match(exportPGN(draw), /Ng8 1\/2-1\/2/);
assert.equal(draw.history.length,8);
console.log("PGN notation, promotions, en passant, disambiguation and results passed.");

const clock = makeClock(1,2,100);
assert.equal(remaining(clock,"w",1600),58500);
assert.equal(remaining(clock,"w",62000),0);
assert.equal(makeClock(0,1),null);
assert.equal(flagResult(game,"b").winner,"w");
assert.match(exportPGN(game,"b",flagResult(game,"b")),/time forfeit/);

const both = recordResult(recordResult(null,win,[0],0,false),mate.status(),[0],0,false,"b",true);
assert.deepEqual([both.whiteWins,both.blackWins,both.timedWins],[1,1,1]);

const tagged = exportPGN(mate,"b",mate.status(),{date:"2026-12-31",control:{minutes:5,bonus:3}});
assert.ok(tagged.includes('[Date "2026.12.31"]'));
assert.ok(tagged.includes('[TimeControl "300+3"]'));
assert.ok(!exportPGN(mate,"b",mate.status(),{date:'2026-12-31" unwanted'}).includes("unwanted"));
