import { ChessGame, PIECE_SYMBOLS, FILES, colorOf, typeOf, indexToSquare, squareToIndex, bestMove, coachMove, moveCode, START } from "./engine.js";
import { positions } from "./positions.js";
import { remaining, makeClock, flagResult, exportPGN, analyzeTurn, recordResult, tiers, slotFor, line, notation, restoreMatch } from "./match.js";
import { playEffect, setLevel } from "./effects.js";
import { dailyPuzzle, dayNumber, finishDaily, isMate, recordPractice, dueReviews } from "./practice.js";
import { expandedStrategies } from "./strategy-data.js";

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const lessons = [
  { piece: "♙", name: "Pawn Power", time: "3 min", lead: "Pawns look small, but they shape the entire battle. They move forward, capture diagonally, and can transform when they reach the far side.", rules: ["Move one square forward—or two from the starting line.", "Capture one square diagonally forward.", "Reach the last rank to promote, usually into a queen.", "Use pawn chains so pawns protect one another."] },
  { piece: "♘", name: "Knight Jumps", time: "3 min", lead: "The knight is the board's acrobat. It moves in an L shape and is the only piece that can jump over others.", rules: ["Move two squares one way, then one to the side.", "A knight in the center can reach up to eight squares.", "Knights are great at forks: attacking two pieces at once.", "Knights on the rim have fewer choices—bring them inward."] },
  { piece: "♗", name: "Bishop Beams", time: "3 min", lead: "Bishops glide diagonally across the board. Each bishop stays on one color for the entire game.", rules: ["Move any distance diagonally when the path is clear.", "Open the center so bishops can see across the board.", "A bishop pair can control both color complexes.", "Look for long diagonal pins against kings and queens."] },
  { piece: "♖", name: "Rook Roads", time: "3 min", lead: "Rooks race in straight lines. They become especially powerful on open files and on the seventh rank.", rules: ["Move any distance up, down, left, or right.", "Put rooks on files with no friendly pawns.", "Connected rooks protect each other.", "Castling activates a rook while protecting your king."] },
  { piece: "♕", name: "Queen Smarts", time: "4 min", lead: "The queen combines a rook and bishop's movement. She is powerful—but bringing her out too soon lets opponents chase her around.", rules: ["Move any distance in a straight or diagonal line.", "The queen is worth about nine pawns, so keep her safe.", "Team the queen with another piece for mating attacks.", "Before moving her, check whether a smaller piece can do the job."] },
  { piece: "♔", name: "King Safety", time: "4 min", lead: "The king moves slowly, but the entire game revolves around him. Checkmate ends the game, so build him a safe home early.", rules: ["Move one square in any direction, but never into check.", "Castle by moving the king two squares toward a rook.", "Keep pawns near your castled king when possible.", "In the endgame, the king becomes a strong fighting piece."] }
];

const openings = [
  {
    category: "opening", name: "Italian Game", family: "OPEN GAME", level: "Friendly & attacking", moves: ["e2e4","e7e5","g1f3","b8c6","f1c4","g8f6","e1g1"],
    plan: "Develop quickly, castle, and aim at the sensitive f7 square.", watch: "Don't launch an attack with only one piece. Bring teammates first.",
    steps: [
      ["A fast, flexible start", "White begins by claiming the center and opening lines for the queen and bishop."],
      ["Claim e4", "The king pawn takes space and opens two pieces at once."],
      ["Meet in the center", "Black answers symmetrically and challenges White's space."],
      ["Develop with a threat", "The knight attacks e5 while moving toward the center."],
      ["Defend and develop", "Black's knight protects e5 and joins the game."],
      ["The Italian bishop", "The bishop points at f7—the pawn protected only by the king."],
      ["A natural defense", "Black develops and attacks the e4 pawn."],
      ["King tucked away", "White castles, protecting the king and activating the rook."]
    ]
  },
  {
    category: "opening", name: "Queen's Gambit", family: "QUEEN'S PAWN", level: "Space & pressure", moves: ["d2d4","d7d5","c2c4","e7e6","b1c3","g8f6"],
    plan: "Pressure d5, build a strong center, and develop smoothly. The c-pawn is offered to pull Black away from the center.", watch: "It is called a gambit, but White can usually recover the pawn.",
    steps: [["Challenge the center", "The Queen's Gambit uses a wing pawn to attack Black's central d5 pawn."],["Start with d4", "White controls e5 and opens the dark-squared bishop."],["Build a mirror", "Black plants a pawn on d5 and claims equal space."],["Offer the c-pawn", "White challenges d5. Taking it can pull Black's pawn away from center control."],["Decline the offer", "Black supports d5 with e6—the Queen's Gambit Declined."],["Add pressure", "The knight develops and attacks d5 again."],["Defend naturally", "Black's knight supports d5 and prepares to castle."]]
  },
  {
    category: "opening", name: "Ruy Lopez", family: "OPEN GAME", level: "Classic & strategic", moves: ["e2e4","e7e5","g1f3","b8c6","f1b5","a7a6","b5a4","g8f6"],
    plan: "Pressure the knight that guards e5, castle early, and slowly increase central pressure.", watch: "Bishop takes knight is not automatically a free pawn—the tactics matter.",
    steps: [["The Spanish Opening", "One of chess's deepest openings starts with quick development and pressure on e5."],["Take central space", "White opens lines and claims e4."],["Answer directly", "Black establishes a foothold on e5."],["Attack the pawn", "The knight develops with tempo against e5."],["Protect e5", "The knight blocks and defends."],["Pin the defender", "The bishop questions the knight that supports e5."],["Ask the bishop", "Black gains space and makes the bishop decide."],["Keep the bishop", "The bishop stays on the useful a4–e8 diagonal."],["Develop with pressure", "Black attacks e4 and gets ready to castle."]]
  },
  {
    category: "opening", name: "London System", family: "QUEEN'S PAWN", level: "Steady & simple", moves: ["d2d4","d7d5","g1f3","g8f6","c1f4","e7e6","e2e3"],
    plan: "Build a sturdy triangle with d4, e3, and c3; develop the bishop outside the pawn chain.", watch: "A system is not autopilot—always check what your opponent threatens.",
    steps: [["A dependable setup", "The London gives White a familiar structure against many Black defenses."],["Plant the d-pawn", "Control e5 and create room for the c1 bishop."],["Match the center", "Black claims d5."],["Knight before trouble", "White develops and supports the center."],["Black develops too", "Both sides prepare to castle."],["The London bishop", "Develop the bishop before e3 would lock it in."],["A solid shell", "Black supports the d5 pawn."],["Complete the triangle", "White supports d4 and opens the other bishop."]]
  },
  {
    category: "opening", name: "Sicilian Defense", family: "BLACK DEFENSE", level: "Sharp & exciting", moves: ["e2e4","c7c5","g1f3","d7d6","d2d4","c5d4","f3d4"],
    plan: "Black fights for d4 from the side and creates an unbalanced game with chances for both players.", watch: "Sicilian positions can become tactical quickly. Develop before grabbing pawns.",
    steps: [["Fight from the side", "Instead of copying e5, Black uses the c-pawn to challenge d4."],["White claims e4", "The most popular first move takes central space."],["The Sicilian reply", "Black controls d4 and creates an uneven pawn structure."],["Prepare d4", "White develops a knight before opening the center."],["Support the center", "Black prepares development and controls e5."],["Break now", "White challenges with d4."],["Trade a wing pawn", "Black exchanges the c-pawn for White's central d-pawn."],["Recapture and develop", "White's knight lands in the center with active options."]]
  },
  {
    category: "opening", name: "King's Indian", family: "INDIAN DEFENSE", level: "Bold counterattack", moves: ["d2d4","g8f6","c2c4","g7g6","b1c3","f8g7","e2e4","d7d6"],
    plan: "Let White build a center, then strike it with ...e5 or ...c5 while the bishop watches the long diagonal.", watch: "Black has less space at first, so timing the pawn break is essential.",
    steps: [["A coiled spring", "Black invites White forward, planning to counterattack the center later."],["White takes space", "The d-pawn controls e5 and c5."],["Flexible development", "Black develops without showing the central pawn plan."],["Build the center", "White adds more queenside space."],["Prepare the fianchetto", "Black will place the bishop on the long diagonal."],["Develop naturally", "White supports e4 and d5."],["The dragon bishop", "The bishop points through the center toward b2."],["The big center", "White plants pawns on d4 and e4."],["Prepare the strike", "Black supports an eventual ...e5 break."]]
  },
  {
    category: "opening", name: "French Defense", family: "BLACK DEFENSE", level: "Solid counterplay", moves: ["e2e4","e7e6","d2d4","d7d5","b1c3","g8f6"],
    plan: "Build a strong pawn chain, then challenge its base with c5 or f6.", watch: "The light-squared bishop can become trapped behind Black's e6 pawn.",
    steps: [["A resilient defense", "Black prepares to challenge White's center with d5."],["White claims e4", "White takes central space."],["Prepare the challenge", "Black supports the coming d5 break."],["Build the center", "White creates a broad pawn duo."],["Strike immediately", "Black attacks e4 and fixes the pawn structure."],["Add support", "White develops and protects e4."],["Pressure the center", "Black's knight attacks e4 and develops naturally."]]
  },
  {
    category: "opening", name: "Caro-Kann Defense", family: "BLACK DEFENSE", level: "Reliable & clear", moves: ["e2e4","c7c6","d2d4","d7d5","b1c3","d5e4","c3e4"],
    plan: "Challenge e4 with d5 while keeping the light-squared bishop free.", watch: "Black must develop actively after the center is exchanged.",
    steps: [["Strong and practical", "The Caro-Kann challenges White without blocking Black's bishop."],["Take space", "White claims e4."],["Support d5", "The c-pawn prepares the central challenge."],["Build a pawn duo", "White supports e4."],["Challenge now", "Black attacks the center."],["Develop", "White protects e4 with a knight."],["Clarify the center", "Black exchanges on e4."],["Centralize", "White's knight recaptures and becomes active."]]
  },
  {
    category: "opening", name: "Scotch Game", family: "OPEN GAME", level: "Direct & active", moves: ["e2e4","e7e5","g1f3","b8c6","d2d4","e5d4","f3d4"],
    plan: "Open the center early and use fast development to create activity.", watch: "An open center makes an uncastled king especially vulnerable.",
    steps: [["Open the board", "The Scotch challenges e5 before White develops the bishop."],["Claim e4", "White begins with central space."],["Answer e5", "Black builds a classical center."],["Develop with tempo", "White attacks e5."],["Defend", "Black develops and protects the pawn."],["Break in the center", "White immediately challenges e5."],["Exchange", "Black takes the d4 pawn."],["Recapture actively", "The knight occupies the center."]]
  },
  {
    category: "opening", name: "Vienna Game", family: "OPEN GAME", level: "Creative attack", moves: ["e2e4","e7e5","b1c3","g8f6","f2f4"],
    plan: "Develop the queenside knight and prepare an f-pawn attack against the king.", watch: "Moving the f-pawn exposes the diagonal toward your own king.",
    steps: [["A flexible attack", "The Vienna keeps several attacking plans available."],["Claim the center", "White opens lines with e4."],["Meet the center", "Black answers classically."],["A different knight", "White develops the b1 knight first."],["Pressure e4", "Black develops with an attack."],["The Vienna Gambit", "White offers the f-pawn to build a fast initiative."]]
  },
  {
    category: "middlegame", name: "Knight Outpost", family: "PIECE ACTIVITY", level: "Build a permanent home", startFen: "4k3/pp6/8/3N4/8/8/PP6/4K3 w - - 0 1", moves: ["d5c7","e8d7"],
    plan: "Place a knight where enemy pawns cannot chase it, especially near the center.", watch: "An outpost matters only when the knight has useful targets from that square.",
    steps: [["A powerful outpost", "The knight on d5 already controls key squares."],["Fork from c7", "The knight checks the king while also attacking a8 and b5."],["Force a response", "The king must move, showing how an active knight gains time."]]
  },
  {
    category: "middlegame", name: "Open-File Rook", family: "ROOK ACTIVITY", level: "Use clear highways", startFen: "6k1/8/8/8/8/8/4R3/4K3 w - - 0 1", moves: ["e2e8","g8f7"],
    plan: "Put rooks on files without pawns, then invade the seventh or eighth rank.", watch: "An open file is useful only if the rook has an entry square.",
    steps: [["Find the highway", "The e-file has no pawns blocking the rook."],["Invade with check", "Re8 reaches the back rank with tempo."],["Make the king react", "Black must leave the checked rank."]]
  },
  {
    category: "middlegame", name: "Passed Pawn", family: "PAWN STRATEGY", level: "Create a runner", startFen: "6k1/8/8/3P4/8/8/8/6K1 w - - 0 1", moves: ["d5d6","g8f7","d6d7"],
    plan: "Advance a passed pawn when it is safe, while using pieces to support its promotion.", watch: "Pushing too soon can make the pawn easier to blockade and capture.",
    steps: [["No pawn can stop it", "A passed pawn has no enemy pawn ahead or on neighboring files."],["Advance", "Every safe step increases the promotion threat."],["Bring the king closer", "Black tries to approach the pawn."],["Reach the seventh", "The pawn is now one step from promotion."]]
  },
  {
    category: "middlegame", name: "Create a Pin", family: "TACTICAL PRESSURE", level: "Limit a defender", startFen: "4k3/4n3/8/8/8/8/8/4R1K1 w - - 0 1", moves: ["e1e7","e8f8"],
    plan: "Attack a piece that cannot move without exposing something more valuable behind it.", watch: "Always verify that the pinned piece truly cannot move or counterattack.",
    steps: [["Line up the targets", "The knight stands between the rook and king."],["Capture with check", "The rook removes the pinned defender and attacks the king."],["The king retreats", "The tactic wins the defender with tempo."]]
  },
  {
    category: "endgame", name: "King Opposition", family: "KING & PAWN", level: "Control the doorway", startFen: "8/4k3/8/8/4K3/8/8/8 w - - 0 1", moves: ["e4e5","e7d7"],
    plan: "Face the enemy king with one square between you to control its route.", watch: "Whose turn it is changes whether opposition helps or hurts.",
    steps: [["Kings become fighters", "In the endgame, the king should move toward the center."],["Take opposition", "Ke5 places the kings face-to-face with one square between."],["Yield ground", "Black must step aside because the kings can never stand adjacent."]]
  },
  {
    category: "endgame", name: "The Rule of the Square", family: "PAWN RACE", level: "Calculate without counting", startFen: "8/8/8/8/P7/8/7k/K7 w - - 0 1", moves: ["a4a5","h2g3","a5a6"],
    plan: "Imagine a square from the pawn to the promotion rank. A king outside it cannot catch the pawn without help.", watch: "Remember to account for whose turn it is and a pawn's initial two-square move.",
    steps: [["Draw the invisible square", "The pawn's distance from promotion defines the catching zone."],["Run", "White starts the race."],["Chase", "The king heads toward the square."],["Keep going", "The pawn stays ahead and threatens promotion."]]
  },
  {
    category: "endgame", name: "Queen Ladder Mate", family: "BASIC CHECKMATE", level: "Shrink the box", startFen: "7k/8/8/8/8/8/4Q3/6K1 w - - 0 1", moves: ["e2e8","h8g7","e8e7"],
    plan: "Use the queen to make the king's available box smaller, then bring your king closer.", watch: "Leave the enemy king at least one legal square until your king is ready, or you may stalemate.",
    steps: [["Build a wall", "The queen can cut off an entire rank or file."],["Shrink the box", "Qe8 confines the king near the corner."],["The king steps away", "Black uses one of its remaining squares."],["Follow carefully", "The queen maintains the barrier without giving stalemate."]]
  },
  {
    category: "endgame", name: "Promote the Pawn", family: "PAWN ENDGAME", level: "Finish the race", startFen: "7k/P7/8/8/8/8/8/7K w - - 0 1", moves: ["a7a8"],
    plan: "Escort a passed pawn to the final rank and promote—usually to a queen.", watch: "Sometimes promoting to a rook or knight avoids stalemate or creates a tactic.",
    steps: [["One step away", "A pawn reaching the farthest rank must become another piece."],["Promotion", "The pawn becomes a queen and the winning plan becomes much easier."]]
  }
];

openings.push(...expandedStrategies);

const puzzles = [
  { name: "Back-rank Beam", difficulty: 1, minLevel: 1, fen: "7k/6pp/8/8/8/8/6PP/5RK1 w - - 0 1", prompt: "White to move: find checkmate in one.", answer: "f1f8", hint: "The rook wants the eighth rank. Black's own pawns trap the king." },
  { name: "Queen Elevator", difficulty: 1, minLevel: 1, fen: "6k1/5ppp/8/8/8/8/6PP/3Q2K1 w - - 0 1", prompt: "White to move: deliver checkmate.", answer: "d1d8", hint: "Look for a queen move that attacks across the entire back rank." },
  { name: "Protected Rook", difficulty: 2, minLevel: 2, fen: "7k/5K2/8/8/8/3B4/8/6R1 w - - 0 1", prompt: "White to move: mate the cornered king.", answer: "g1g8", hint: "Your king protects g8, and the bishop quietly covers h7." },
  { name: "Win the Queen", difficulty: 2, minLevel: 2, fen: "8/8/3q1k2/8/8/2N5/8/4K3 w - - 0 1", prompt: "Fork practice: check the king and attack the queen.", answer: "c3e4", hint: "Find the knight jump that checks f6 and attacks d6." },
  { name: "Left-side Ladder", difficulty: 2, minLevel: 3, fen: "k7/pp6/8/8/8/8/PP6/2R3K1 w - - 0 1", prompt: "Find the rook checkmate on the far rank.", answer: "c1c8", hint: "Black's pawns leave the king no flight square." },
  { name: "Mirror Elevator", difficulty: 2, minLevel: 3, fen: "1k6/ppp5/8/8/8/8/PP6/4Q1K1 w - - 0 1", prompt: "Use the queen to mate on the eighth rank.", answer: "e1e8", hint: "The queen can attack sideways after reaching e8." },
  { name: "Queen Beam", difficulty: 3, minLevel: 4, fen: "7k/6pp/8/8/8/8/6PP/5QK1 w - - 0 1", prompt: "Find the quiet-looking queen move that is checkmate.", answer: "f1f8", hint: "The back rank is sealed by Black's own pawns." },
  { name: "Central Knight Fork", difficulty: 3, minLevel: 5, fen: "8/8/2q3k1/8/8/3N4/8/4K3 w - - 0 1", prompt: "Check the king and attack the queen at the same time.", answer: "d3e5", hint: "A knight on e5 attacks both g6 and c6." }
];

// Append only. The original eight indices are already stored in player profiles.
const collections = [
  ["Twin rooks", "Use one rook to cut off escape squares. Give check with the other."],
  ["Queen & king", "The king can protect a checking queen or guard the escape route."],
  ["Bishop finish", "Find a diagonal check while the rook guards the exits."],
  ["Knight finish", "Look for a knight check that leaves the king nowhere to go."],
  ["Queen & bishop", "Check the diagonals shared by the bishop and queen."],
  ["Knight forks", "Look for a square one knight jump from both the king and queen."]
];
positions.forEach(([group, fen, answer], i) => {
  const [theme,hint] = collections[group];
  const number = i % 40 + 1;
  puzzles.push({ theme, name: theme + " · " + number, fen:fen + " w - - 0 1", answer, hint,
    difficulty:group < 2 ? 1 : group < 4 ? 2 : 3, minLevel:Math.ceil(number / 4),
    prompt:group === 5 ? "Check the king and fork the queen." : "White to move. Find mate in one." });
});

const state = {
  xp: 0, lessons: [], puzzles: [], streak: 1, lastVisit: null,
  sessionScore: 0, soundEnabled: true, skills: {}, player: null, updatedAt: null
};

const preferences = { volume: 65, spokenCheers: false, theme: "light", pieceTheme: "whit", difficulty: "knight" };
const LETTER_PIECES = { K:"K", Q:"Q", R:"R", B:"B", N:"N", P:"P", k:"K", q:"Q", r:"R", b:"B", n:"N", p:"P" };

function loadPreferences() {
  try { Object.assign(preferences, JSON.parse(localStorage.getItem("whitChessPreferences") || "{}")); } catch { /* use friendly defaults */ }
  if (!["light","dark"].includes(preferences.theme)) preferences.theme = "light";
  if (!["whit","classic","candy","neon","wood","letters"].includes(preferences.pieceTheme)) preferences.pieceTheme = "classic";
  if (![...tiers,"adaptive"].includes(preferences.difficulty)) preferences.difficulty = "knight";
  applyPreferences();
}

function applyPreferences() {
  if (!Number.isFinite(preferences.volume)) preferences.volume = 65;
  preferences.volume = Math.max(0, Math.min(100, preferences.volume));
  $("#effectsVolume").value = preferences.volume;
  $("#spokenCheers").checked = preferences.spokenCheers === true;
  updateMix();
  document.documentElement.dataset.theme = preferences.theme;
  document.documentElement.dataset.pieceTheme = preferences.pieceTheme;
  const themeButton = $("#themeToggle");
  if (themeButton) {
    const dark = preferences.theme === "dark";
    themeButton.textContent = dark ? "☀️ Light mode" : "🌙 Dark mode";
    themeButton.setAttribute("aria-pressed", String(dark));
  }
  if ($("#pieceThemeSelect")) $("#pieceThemeSelect").value = preferences.pieceTheme;
  if (!activeSlot) $("#difficultySelect").value = preferences.difficulty;
}

function saveLocal(key, value) {
  try { localStorage.setItem(key, value); }
  catch { showToast("Browser storage unavailable. Keep this tab open to retain progress."); }
}

function savePreferences() {
  saveLocal("whitChessPreferences", JSON.stringify(preferences));
  applyPreferences();
}

function addArtwork(token, piece) {
  if (preferences.pieceTheme !== "whit") return;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  const shape = document.createElementNS(ns, "use");
  shape.setAttribute("href", "#whit-" + typeOf(piece));
  svg.setAttribute("viewBox", "0 0 64 64");
  svg.setAttribute("aria-hidden", "true");
  svg.append(shape);
  token.classList.add("sculpted");
  token.append(svg);
}

function pieceSymbol(piece) {
  return preferences.pieceTheme === "letters" ? LETTER_PIECES[piece] : PIECE_SYMBOLS[piece];
}

const fromDisk = location.protocol === "file:";
const API_BASE = fromDisk ? "" : (window.WHIT_CHESS_CONFIG?.apiBase || "").replace(/\/$/, "");
let syncTimer;

let saveRevision = 0;
let sessionEpoch = 0;
let syncTail = Promise.resolve();
let conflict = null;
let account = { owner: null, base: null, dirty: false };
const progressKey = "whutTheChessProgress";

function readSave(key) {
  try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; }
}

function persistProgress() {
  const data = JSON.stringify({ ...progressSnapshot(), account });
  saveLocal(progressKey, data);
  if (account.owner) saveLocal(progressKey + ":" + account.owner, data);
}

function loadProgress() {
  const local = readSave(progressKey);
  if (local) {
    for (const key of Object.keys(progressSnapshot())) {
      if (local[key] != null) state[key] = local[key];
    }
    if (local.account?.owner) account = local.account;
  }
  if (updateVisit()) persistProgress();
  updateProgressUI();
}

function updateVisit() {
  const today = new Date().toISOString().slice(0, 10);
  if (state.lastVisit !== today) {
    if (state.lastVisit) {
      const days = Math.round((new Date(today) - new Date(state.lastVisit)) / 86400000);
      state.streak = days === 1 ? (state.streak || 0) + 1 : 1;
    }
    state.lastVisit = today;
    return true;
  }
  return false;
}

function saveProgress() {
  state.updatedAt = new Date().toISOString();
  saveRevision++;
  account.dirty = true;
  persistProgress();
  if (state.player && !conflict) {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(syncProgress, 650);
  }
}

function progressSnapshot() {
  return { xp: state.xp, lessons: state.lessons, puzzles: state.puzzles, streak: state.streak, lastVisit: state.lastVisit, soundEnabled: state.soundEnabled, skills: state.skills, updatedAt: state.updatedAt };
}

async function apiRequest(path, options = {}) {
  if (!API_BASE) throw new Error("Progress server is not configured.");
  const controller = new AbortController();
  const timer = setTimeout(()=>controller.abort(),15000);
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      credentials: "include", cache:"no-store", ...options, signal:controller.signal,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) }
    });
    const payload = response.status === 204 ? null : await response.json();
    if (response.status === 409 && path === "/api/progress" && payload?.progress)
      return { conflict:payload.progress };
    if (!response.ok) throw new Error(payload?.detail || "The progress server could not complete that request.");
    return payload;
  } catch (error) {
    if (controller.signal.aborted) throw new Error("The server took too long. Check your connection and try again.");
    if (error instanceof SyntaxError) throw new Error("The server returned an unreadable response.");
    throw error;
  } finally { clearTimeout(timer); }
}

function syncProgress() {
  const epoch = sessionEpoch;
  const revision = saveRevision;
  syncTail = syncTail.then(async () => {
    if (!state.player || epoch !== sessionEpoch || conflict || !navigator.onLine || revision !== saveRevision) return;
    try {
      // A previous queued write may have advanced the base since this save was scheduled.
      const body = JSON.stringify({...progressSnapshot(),baseUpdatedAt:account.base ?? null});
      const result = await apiRequest("/api/progress", { method: "PUT", body });
      if (epoch !== sessionEpoch || !state.player) return;
      if (result.conflict) {
        showSaveConflict(result.conflict);
        return;
      }
      // The server only normalizes the arrays and stamps the save. Never copy
      // a response over newer local moves, lesson focus or an open profile form.
      account.base = result.progress.updatedAt;
      account.dirty = revision !== saveRevision;
      persistProgress();
      if (!account.dirty) syncMessage(true, "Progress synced.");
    } catch {
      if (epoch === sessionEpoch) syncMessage(false, "Sync unavailable. Your game can continue here.");
    }
  });
  return syncTail;
}

function syncMessage(online, message) {
  $("#profileStatus").classList.toggle("online", online);
  $("#profileStatus p").textContent = message;
}

function showSaveConflict(remote) {
  conflict = remote;
  account.dirty = true;
  persistProgress();
  $("#saveConflict").hidden = false;
  $("#saveComparison").textContent = "Device " + state.xp + " XP · Cloud " + remote.xp + " XP";
  setProfileStatus(false, "Both saves changed. Choose a save before syncing.");
  showToast("Two saves found. Open your profile to choose.");
}

function resetSession() {
  clearTimeout(syncTimer);
  sessionEpoch++;
  state.player = null;
  conflict = null;
  $("#saveConflict").hidden = true;
}

function connectPlayer(session, explicit = false) {
  resetSession();
  state.player = session.player;
  const owner = session.player.id;
  const remote = session.progress || {};
  const saved = account.owner === owner ? { ...progressSnapshot(), account } : readSave(progressKey + ":" + owner);
  const pending = saved?.account?.owner === owner && saved.account.dirty;
  const importGuest = explicit && !account.owner && state.xp > (remote.xp || 0) && !saved;
  account = { owner, base: remote.updatedAt ?? null, dirty: Boolean(pending || importGuest) };
  const local = pending ? saved : progressSnapshot();
  applyRemoteProgress(account.dirty ? local : remote);
  openMatch();
  if (pending && (saved.account.base ?? null) !== account.base) {
    account.base = saved.account.base;
    showSaveConflict(remote);
    return;
  }
  setProfileStatus(true, account.dirty ? "Syncing progress…" : "Signed in as " + state.player.username);
  if (updateVisit()) {
    saveProgress();
    updateProgressUI();
  } else if (account.dirty) return syncProgress();
}

$("#keepLocal").onclick = () => {
  if (!conflict) return;
  account.base = conflict.updatedAt;
  conflict = null;
  $("#saveConflict").hidden = true;
  saveProgress();
};
$("#keepCloud").onclick = () => {
  if (!conflict) return;
  account.base = conflict.updatedAt;
  account.dirty = false;
  applyRemoteProgress(conflict);
  conflict = null;
  $("#saveConflict").hidden = true;
  syncMessage(true, "Cloud progress restored.");
};

function applyRemoteProgress(progress) {
  if (!progress) return;
  ["xp", "streak", "lastVisit", "soundEnabled", "updatedAt"].forEach(key => {
    if (progress[key] !== undefined && progress[key] !== null) state[key] = progress[key];
  });
  state.lessons = Array.isArray(progress.lessons) ? progress.lessons : state.lessons;
  state.puzzles = Array.isArray(progress.puzzles) ? progress.puzzles : state.puzzles;
  state.skills = progress.skills && typeof progress.skills === "object" ? progress.skills : state.skills;
  persistProgress();
  updateProgressUI(); renderLessons();
  if (challengeMode === "puzzles") resetChallenge(); else renderChallenge();
  updateSoundButton();
}

function awardXP(amount, reason = "Nice work!") {
  state.xp += amount;
  state.sessionScore += amount;
  saveProgress(); updateProgressUI();
  if (reason === "Legal move") {
    const credit = $("#moveCredit");
    credit.textContent = "+" + amount + " XP";
    clearTimeout(awardXP.timer);
    awardXP.timer = setTimeout(() => { credit.textContent = ""; }, 1500);
  } else showToast(`+${amount} XP · ${reason}`);
}

function updateProgressUI() {
  renderPractice();
  showStats();
  const level = Math.floor((state.xp || 0) / 100) + 1;
  const within = (state.xp || 0) % 100;
  $("#levelBadge").textContent = `LV ${level}`;
  $("#xpLabel").textContent = `${state.xp || 0} XP`;
  $("#xpBar").style.width = `${within}%`;
  $("#streakCount").textContent = state.streak || 1;
  $("#sessionScore").textContent = state.sessionScore;
  const pieceLessonsDone = (state.lessons || []).filter(index => index < lessons.length).length;
  $("#lessonCount").textContent = `${pieceLessonsDone} / ${lessons.length}`;
  $("#profileLabel").textContent = state.player?.username || "Local player";
}

function showToast(message) {
  const toast = $("#toast"); toast.textContent = message; toast.classList.add("show");
  clearTimeout(showToast.timer); showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

function celebrate() {
  cheerSound();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  clearTimeout(celebrate.timer);
  const colors = ["#7258e8", "#ff6b6b", "#ffc947", "#48c9a6", "#5c9df5"];
  const cheers = ["YAY!", "AWESOME!", "YOU DID IT!", "HOORAY!", "NICE MOVE!"];
  const wrap = $("#confetti"); wrap.innerHTML = "";
  for (let i = 0; i < 50; i += 1) {
    const bit = document.createElement("i");
    bit.style.left = `${Math.random() * 100}%`; bit.style.background = colors[i % colors.length];
    if (i % 5 === 0) { bit.className = "yay-word"; bit.textContent = cheers[(i / 5) % cheers.length]; }
    bit.style.setProperty("--drift", `${Math.random() * 220 - 110}px`); bit.style.animationDelay = `${Math.random() * .35}s`;
    wrap.append(bit);
  }
  celebrate.timer = setTimeout(() => wrap.innerHTML = "", 2200);
}

function volume() {
  return state.soundEnabled ? preferences.volume / 100 : 0;
}

let speaking = false;
function updateMix() {
  setLevel(volume());
  $("#volumeLabel").textContent = preferences.volume + "%";
  $("#previewSound").disabled = !volume();
  if (speaking && (!volume() || !preferences.spokenCheers)) window.speechSynthesis?.cancel();
}

function cheerSound() {
  if (!volume() || !preferences.spokenCheers || !window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
  try {
    const voice = speechSynthesis.getVoices().find(v => v.localService && /^en[-_]/i.test(v.lang));
    if (!voice || speechSynthesis.speaking || speechSynthesis.pending) return;
    const cheer = new SpeechSynthesisUtterance("Way to go!");
    cheer.voice = voice;
    cheer.volume = volume() * .7;
    cheer.onend = cheer.onerror = () => { speaking = false; };
    speechSynthesis.speak(cheer);
    speaking = true;
  } catch { /* Optional device speech may be disabled. */ }
}

function sound(kind = "move") {
  playEffect(kind, volume());
}
$("#effectsVolume").oninput = event => {
  preferences.volume = event.target.valueAsNumber;
  updateMix();
};
$("#effectsVolume").onchange = savePreferences;
$("#spokenCheers").onchange = event => {
  preferences.spokenCheers = event.target.checked;
  savePreferences();
  cheerSound();
};
$("#previewSound").onclick = () => sound("capture");

function updateSoundButton() {
  updateMix();
  const button = $("#soundToggle");
  button.textContent = state.soundEnabled ? "🔊 Sound on" : "🔇 Sound off";
  button.setAttribute("aria-pressed", String(state.soundEnabled));
}

function setProfileStatus(online, message) {
  const status = $("#profileStatus");
  status.classList.toggle("online", online);
  status.querySelector("p").textContent = message;
  const signedIn = Boolean(state.player);
  $("#loginForm").hidden = signedIn;
  $("#forgotPanel").hidden = signedIn;
  $("#registerPanel").hidden = signedIn;
  $("#profileForm").hidden = !signedIn;
  $("#signoutButton").hidden = !signedIn;
  if (signedIn) renderProfileEditor();
  updateProgressUI();
}

function renderProfileEditor() {
  if (!state.player) return;
  $("#profileUsername").textContent = state.player.username;
  $("#profileName").value = state.player.displayName || "";
  $("#profileEmail").value = state.player.email || "";
  const emailStatus = $("#emailStatus");
  if (!state.player.email) {
    emailStatus.textContent = "Add and verify an email to enable PIN recovery.";
    emailStatus.className = "email-status";
  } else if (state.player.emailVerified) {
    emailStatus.textContent = "✓ Email verified · PIN recovery ready";
    emailStatus.className = "email-status verified";
  } else {
    emailStatus.textContent = "Email not verified yet. Check your inbox.";
    emailStatus.className = "email-status pending";
  }
  $("#resendVerification").hidden = !state.player.email || state.player.emailVerified;
}

async function restoreRemoteSession() {
  const epoch = sessionEpoch;
  try {
    const session = await apiRequest("/api/me");
    if (epoch === sessionEpoch) await connectPlayer(session);
  } catch {
    if (epoch !== sessionEpoch) return;
    resetSession();
    setProfileStatus(false, "Playing locally. Account sync is unavailable.");
  }
}

async function submitProfileForm(event, mode) {
  event.preventDefault();
  const form = event.currentTarget;
  const username = form.elements.username.value.trim();
  const pin = form.elements.pin.value;
  const body = { username, pin };
  if (mode === "register") body.inviteCode = form.elements.inviteCode.value;
  const submit = form.querySelector('button[type="submit"]');
  submit.disabled = true; submit.textContent = mode === "register" ? "Creating player…" : "Signing in…";
  try {
    const result = await apiRequest(`/auth/${mode}`, { method: "POST", body: JSON.stringify(body) });
    await connectPlayer(result, true);
    form.reset(); showToast(`Welcome, ${state.player.username}!`); sound("success");
  } catch (error) {
    setProfileStatus(false, error.message);
    sound("error");
  } finally {
    submit.disabled = false; submit.textContent = mode === "register" ? "Create player" : "Sign in and sync";
  }
}

async function savePlayerProfile(event) {
  event.preventDefault();
  const form = event.currentTarget, submit = form.querySelector('button[type="submit"]');
  submit.disabled = true; submit.textContent = "Saving…";
  try {
    const result = await apiRequest("/api/profile", {
      method: "PUT",
      body: JSON.stringify({ displayName: form.elements.displayName.value, email: form.elements.email.value })
    });
    state.player = result.player; renderProfileEditor(); updateProgressUI();
    setProfileStatus(true, result.message || "Profile saved."); showToast("Profile saved"); sound("success");
  } catch (error) { setProfileStatus(true, error.message); sound("error"); }
  finally { submit.disabled = false; submit.textContent = "Save profile"; }
}

async function requestPinReset(event) {
  event.preventDefault();
  const form = event.currentTarget, submit = form.querySelector('button[type="submit"]');
  submit.disabled = true; submit.textContent = "Sending…";
  try {
    const result = await apiRequest("/auth/request-pin-reset", {
      method: "POST",
      body: JSON.stringify({ username: form.elements.username.value.trim(), email: form.elements.email.value.trim() })
    });
    setProfileStatus(false, result.message); form.reset(); showToast("Check your email");
  } catch (error) { setProfileStatus(false, error.message); }
  finally { submit.disabled = false; submit.textContent = "Email a reset link"; }
}

let activeResetToken = null;
function showResetPinPanel(message) {
  setProfileStatus(false, message);
  $("#resetPinForm").hidden = false;
  $("#loginForm").hidden = true;
  $("#forgotPanel").hidden = true;
  $("#registerPanel").hidden = true;
  $("#profileForm").hidden = true;
  $("#signoutButton").hidden = true;
}

async function resetPin(event) {
  event.preventDefault();
  const form = event.currentTarget, pin = form.elements.pin.value, confirmPin = form.elements.confirmPin.value;
  if (pin !== confirmPin) { showResetPinPanel("The two PIN entries do not match."); sound("error"); return; }
  const submit = form.querySelector('button[type="submit"]'); submit.disabled = true; submit.textContent = "Updating…";
  try {
    const result = await apiRequest("/auth/reset-pin", { method: "POST", body: JSON.stringify({ token: activeResetToken, pin }) });
    activeResetToken = null; history.replaceState(null, "", `${location.pathname}${location.search}`); form.hidden = true; form.reset();
    resetSession(); setProfileStatus(false, result.message); $("#loginForm").hidden = false; showToast("PIN updated"); sound("success");
  } catch (error) { showResetPinPanel(error.message); sound("error"); }
  finally { submit.disabled = false; submit.textContent = "Update PIN"; }
}

async function handleAccountLink() {
  const params = new URLSearchParams(location.hash.slice(1));
  const verificationToken = params.get("verify-email");
  activeResetToken = params.get("reset-pin");
  if (!verificationToken && !activeResetToken) return;
  $("#profileModal").hidden = false;
  $(".profile-close").focus();
  if (activeResetToken) {
    showResetPinPanel("Reset link accepted. Choose a new six-digit PIN.");
    return;
  }
  try {
    const result = await apiRequest("/auth/verify-email", { method: "POST", body: JSON.stringify({ token: verificationToken }) });
    history.replaceState(null, "", `${location.pathname}${location.search}`);
    if (state.player) { state.player.emailVerified = true; renderProfileEditor(); }
    setProfileStatus(Boolean(state.player), result.message); showToast("Email verified"); sound("success");
  } catch (error) { setProfileStatus(Boolean(state.player), error.message); sound("error"); }
}

$("#profileButton").addEventListener("click", () => { $("#profileModal").hidden = false; (state.player ? $("#profileName") : $("#loginUsername")).focus(); });
function closeProfile() {
  $("#profileModal").hidden = true;
  $("#profileButton").focus();
}
$$('[data-close-profile]').forEach(control => control.addEventListener("click", closeProfile));
document.addEventListener("keydown", event => {
  const modal = $("#profileModal");
  if (modal.hidden || document.querySelector("dialog[open]")) return;
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    closeProfile();
  } else if (event.key === "Tab") {
    const controls = [...modal.querySelectorAll("button,input,select,textarea,a[href],[tabindex]")]
      .filter(el => el.tabIndex >= 0 && !el.matches(":disabled") && el.getClientRects().length);
    const first = controls[0], last = controls.at(-1);
    if (!controls.includes(document.activeElement) || document.activeElement === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }
}, true);
$("#loginForm").addEventListener("submit", event => submitProfileForm(event, "login"));
$("#registerForm").addEventListener("submit", event => submitProfileForm(event, "register"));
$("#profileForm").addEventListener("submit", savePlayerProfile);
$("#resetRequestForm").addEventListener("submit", requestPinReset);
$("#resetPinForm").addEventListener("submit", resetPin);
$("#resendVerification").addEventListener("click", async event => {
  const button = event.currentTarget; button.disabled = true;
  try { const result = await apiRequest("/api/profile/send-verification", { method: "POST" }); setProfileStatus(true, result.message); showToast("Verification sent"); }
  catch (error) { setProfileStatus(true, error.message); }
  finally { button.disabled = false; }
});
$("#signoutButton").addEventListener("click", async () => {
  resetSession();
  // Keep unsent account edits in their owner-specific save and start a guest game.
  account = { owner: null, base: null, dirty: false };
  state.sessionScore = 0;
  applyRemoteProgress({ xp:0, lessons:[], puzzles:[], skills:{}, streak:1,
    lastVisit:new Date().toISOString().slice(0,10), updatedAt:new Date().toISOString() });
  openMatch();
  setChallengeMode("puzzles");
  $("#profileEmail").value = "";
  $("#profileName").value = "";
  $("#profileUsername").textContent = "";
  const epoch = sessionEpoch;
  try {
    await apiRequest("/auth/logout", { method: "POST" });
    if (epoch !== sessionEpoch) return;
    setProfileStatus(false, "Signed out. Sign in again to resume your saved progress.");
    showToast("Signed out");
  } catch {
    if (epoch !== sessionEpoch) return;
    setProfileStatus(false, "Server sign-out failed. Reconnect and sign out before sharing this device.");
    showToast("Could not confirm server sign-out.");
  }
});
$("#soundToggle").addEventListener("click", () => { state.soundEnabled = !state.soundEnabled; saveProgress(); updateSoundButton(); if (state.soundEnabled) sound("success");  });

function renderBoard(element, board, options = {}) {
  const { selected = null, legal = [], hint = [], lastMove = null, onClick = null, target = null, labels = true } = options;
  const focusedSquare = document.activeElement?.closest?.(".square")?.closest(".board") === element ? Number(document.activeElement.dataset.index) : null;
  element.innerHTML = "";
  const animate = lastMove && element.renderedMove !== lastMove;
  element.renderedMove = lastMove;
  let rank;
  const reverse = options.reverse ?? (element.id === "playBoard" ? flipped : element.id === "reviewBoard" && reviewSide === "b");
  element.dataset.reverse = String(reverse);
  board.forEach((_, visual) => {
    const index = reverse ? 63 - visual : visual;
    const piece = board[index];
    if (visual % 8 === 0) {
      rank = document.createElement("div");
      rank.setAttribute("role", "row");
      element.append(rank);
    }
    const row = Math.floor(index / 8), col = index % 8;
    const square = document.createElement("button");
    square.className = `square ${(row + col) % 2 ? "dark" : "light"}`;
    square.type = "button"; square.dataset.index = index;
    square.setAttribute("role", "gridcell");
    square.setAttribute("aria-selected", String(index === selected));
    square.setAttribute("aria-disabled", String(!onClick));
    if (onClick) square.tabIndex = index === (focusedSquare ?? selected ?? (reverse ? 4 : 60)) ? 0 : -1;
    square.setAttribute("aria-label", `${indexToSquare(index)}${piece ? `, ${colorOf(piece) === "w" ? "white" : "black"} ${pieceName(piece)}` : ", empty"}${index === selected ? ", selected" : ""}${legal.some(item => item.to === index) ? ", legal destination" : ""}${hint.includes(index) ? ", suggested move" : ""}${target === index ? ", target" : ""}${lastMove?.to === index ? ", last move" : ""}`);
    if (index === selected) square.classList.add("selected");
    const move = legal.find(item => item.to === index);
    if (move) square.classList.add("legal", move.captured ? "capture" : "quiet");
    if (lastMove && (lastMove.from === index || lastMove.to === index)) square.classList.add("last");
    if (hint.includes(index)) square.classList.add("hint");
    if (piece) {
      const token = document.createElement("span"); token.className = `piece ${colorOf(piece) === "w" ? "white" : "black"}`;
      token.textContent = pieceSymbol(piece); addArtwork(token, piece); square.append(token);
      if (animate && lastMove.to === index) {
        square.classList.add("just-moved");
        const dx = lastMove.from % 8 - index % 8;
        const dy = Math.floor(lastMove.from / 8) - row;
        token.style.setProperty("--start-x", dx * (reverse ? -100 : 100) + "%");
        token.style.setProperty("--start-y", dy * (reverse ? -100 : 100) + "%");
        if (lastMove.captured) square.classList.add("took-piece");
      }
    }
    if (target === index) { const star = document.createElement("span"); star.className = "piece"; star.textContent = "⭐"; square.append(star); }
    if (labels && visual % 8 === 0) { const label = document.createElement("span"); label.className = "coord rank"; label.setAttribute("aria-hidden","true"); label.dataset.coordinate = 8 - row; square.append(label); }
    if (labels && visual >= 56) { const label = document.createElement("span"); label.className = "coord file"; label.setAttribute("aria-hidden","true"); label.dataset.coordinate = FILES[col]; square.append(label); }
    if (onClick) square.addEventListener("click", () => onClick(index)); else square.disabled = true;
    rank.append(square);
  });
  if (focusedSquare !== null) element.querySelector(`[data-index="${focusedSquare}"]`)?.focus({preventScroll:true});
}

// Roving keyboard focus on the play board, with no change to chess rules.
for (const playBoardElement of $$(".board")) {
playBoardElement.addEventListener("keydown", event => {
  const square = event.target.closest(".square");
  if (!square || !playBoardElement.contains(square)) return;
  const directions = {ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]};
  const delta = directions[event.key];
  if (!delta && event.key !== "Home" && event.key !== "End") return;
  event.preventDefault();
  const orient = n => playBoardElement.dataset.reverse === "true" ? 63 - n : n;
  const index = orient(Number(square.dataset.index));
  const row = Math.floor(index/8), col = index%8;
  const target = event.key === "Home" ? row*8 : event.key === "End" ? row*8+7 :
    Math.max(0,Math.min(7,row+delta[0]))*8 + Math.max(0,Math.min(7,col+delta[1]));
  if (target === index) return;
  square.tabIndex = -1;
  const next = playBoardElement.querySelector(`[data-index="${orient(target)}"]`);
  if (next) { next.tabIndex = 0; next.focus(); }
});
}
function announceChessStatus(message) {
  const region = document.getElementById("chessStatusAnnouncement");
  if (region && region.textContent !== message) region.textContent = message;
}

function pieceName(piece) {
  return ({ p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" })[typeOf(piece)] || "piece";
}

function switchView(name) {
  if (name === "challenges") refreshPractice();
  $("#toast").classList.remove("show");
  $("#confetti").replaceChildren();
  document.dispatchEvent(new Event("whit:cancel"));
  $$(".view").forEach(v => v.classList.toggle("active", v.id === `view-${name}`));
  $$(".nav-tab").forEach(v => v.classList.toggle("active", v.dataset.viewTarget === name));
  $$(".nav-tab").forEach(tab => tab.setAttribute("aria-current", String(tab.classList.contains("active"))));
  window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
}

$$('[data-view-target]').forEach(button => button.addEventListener("click", () => switchView(button.dataset.viewTarget)));

// Play mode
let playGame = new ChessGame();
let playerSide = "w", flipped = false;
const firstPly = side => side === "b" ? 2 : 1;
const playerMoves = () => Math.floor((playGame.history.length + (playerSide === "w" ? 1 : 0)) / 2);
let reviewGame, reviewSide;
let clock = null, timeoutResult = null, reviewResult = null;
const matchStatus = () => timeoutResult ?? playGame.status();
function showClock() {
  const panel = $("#clocks");
  panel.hidden = !clock;
  if (!clock) return;
  for (const side of ["w","b"]) {
    const live = side === playGame.turn && !timeoutResult && !clock.done;
    const seconds = Math.ceil((live ? remaining(clock,side) : clock[side]) / 1000);
    const cell = $("#clock-" + side);
    cell.textContent = (playerSide === side ? "You" : "Whit") + " · " +
      Math.floor(seconds/60) + ":" + String(seconds%60).padStart(2,"0");
    cell.classList.toggle("running",live);
    cell.classList.toggle("urgent",live && seconds <= 10);
  }
}
function checkClock() {
  if (timeoutResult) return false;
  if (!clock || clock.done) return true;
  if (remaining(clock,playGame.turn) > 0) return true;
  timeoutResult = flagResult(playGame,playGame.turn);
  clock[playGame.turn] = 0;
  cancelReply();
  botThinking = false;
  pendingPromotion = null;
  promotionDialog.close();
  playSelected = null; playLegal = []; playHint = [];
  finishGame(timeoutResult);
  renderPlay();
  return false;
}
function passClock(side, at) {
  if (!clock) return;
  clock[side] = remaining(clock, side, at) + clock.bonus*1000;
  clock.since = Date.now();
  clock.done = playGame.status().over;
}
setInterval(() => {
  if (clock && !clock.done && !timeoutResult && checkClock()) showClock();
},200);

let playSelected = null;
let playLegal = [];
let playHint = [];
let botThinking = false;
let botTimer = null;
let searchWorker = null;
function cancelReply() {
  matchGeneration += 1;
  clearTimeout(botTimer);
  botTimer = null;
  searchWorker?.terminate();
  searchWorker = null;
}
let matchGeneration = 0;
let moveStory = [];
let gameXP = 0;
let winAwarded = false;
let missionAwarded = false;
const creditedMoves = new Set();
const missions = { center: false, develop: false, castle: false };

let grades = [];
let activeTier = 2;
let changedLevel = false;
function effectiveTier() {
  return $("#difficultySelect").value === "adaptive" ? activeTier : tiers.indexOf($("#difficultySelect").value);
}

function tierName(index) {
  return $("#difficultySelect").querySelector('[value="' + tiers[index] + '"]').textContent.split(" · ")[0];
}

function showStats() {
  const s = state.skills.matches;
  const total = s ? s.win + s.draw + s.loss : 0;
  const pct = (n,d) => d ? Math.round(n * 100 / d) + "%" : "—";
  const metrics = [
    ["Games",total], ["Win rate",pct(s?.win,total)], ["Best win streak",s?.best || 0],
    ["Move accuracy",pct(s?.accurate,s?.moves)], ["Tactics solved",state.puzzles.length],
    ["Tactic accuracy",pct(state.skills.tactics?.correct,state.skills.tactics?.attempts)]
  ];
  $("#statsGrid").replaceChildren(...metrics.map(([label, value]) => {
    const item = document.createElement("div");
    const amount = document.createElement("b");
    amount.textContent = value;
    item.append(amount,label);
    return item;
  }));
  $("#resultsLine").textContent = total ? s.win + " wins · " + s.draw + " draws · " + s.loss + " losses" : "Finish a match to see your results.";
  $("#trend").replaceChildren(...(s?.recent || []).map(result => {
    const bar = document.createElement("li");
    const mark = document.createElement("span");
    mark.style.height = Math.max(3, result.accuracy) + "%";
    mark.className = result.outcome;
    bar.setAttribute("aria-label", result.outcome + ", " + result.accuracy + "%");
    bar.append(mark, result.outcome[0].toUpperCase(), document.createElement("br"), result.accuracy + "%");
    return bar;
  }));
  $("#adaptiveNote").hidden = $("#difficultySelect").value !== "adaptive";
  const next = s?.tier ?? 2;
  $("#adaptiveNote").textContent = "Adaptive · " + tierName(activeTier) +
    (next !== activeTier ? ". Next game: " + tierName(next) : ". Two straight wins or losses adjust the next game by one level.");
}

function describeMove(move) {
  return indexToSquare(move.from) + " → " + indexToSquare(move.to) +
    (move.promotion ? " = " + pieceName(move.promotion) : "");
}
function showInsight(index) {
  const ply = index % 2 === firstPly(reviewSide) % 2 ? index : index - 1;
  const box = $("#insight");
  box.hidden = ply < 1;
  const compare = $("#compareLine");
  compare.hidden = ply < 1;
  compare.textContent = "Show Coach’s move";
  compare.onclick = null;
  if (box.hidden) return;
  const note = analyzeTurn(reviewGame, ply);
  compare.hidden = notation(note.played) === notation(note.alternative);
  const start = new ChessGame();
  start.restore(reviewGame.history[ply - 1]);
  start.history = reviewGame.history.slice(0, ply - 1);
  let preview = start;
  let phase = 0;
  compare.onclick = () => {
    if (phase === 2) return showPosition(index);
    const move = phase === 0 ? note.alternative : note.bestReply;
    preview = preview.preview(move);
    renderBoard($("#reviewBoard"), preview.board, {lastMove:move});
    $("#reviewStatus").textContent = (phase ? "Possible reply" : "Coach’s move") + " · " + describeMove(move);
    $("#insightTitle").textContent = "Practice line · move " + Math.ceil(ply / 2);
    $("#insightReason").textContent = "You played " + describeMove(note.played) + ". Compare the threats after " + describeMove(note.alternative) + ".";
    $("#insightLine").textContent = preview.status().type === "checkmate" ? "Checkmate!" : "Your game is unchanged.";
    phase = phase || !note.bestReply ? 2 : 1;
    compare.textContent = phase === 1 ? "Show possible reply" : "Back to your game";
  };
  $("#insightTitle").textContent = "Your move " + Math.ceil(ply / 2) + " · " + describeMove(note.played);
  $("#insightReason").textContent = note.reason;
  $("#insightLine").textContent = [
    note.reply && "Possible reply " + describeMove(note.reply),
    !note.sound && "Try " + describeMove(note.alternative) + " instead"
  ].filter(Boolean).join(". ");
}

function keyPly() {
  const worst = Math.max(...grades);
  return firstPly(playerSide) + 2 * (worst >= 100 ? grades.indexOf(worst) : Math.max(0, grades.length - 1));
}
function victoryBadges(stats) {
  return [
    ["First victory", "Win a game", stats?.win >= 1],
    ["Both sides", "Win as White and Black", !!(stats?.whiteWins && stats?.blackWins)],
    ["Hat trick", "Win three games in a row", stats?.best >= 3],
    ["Beat the clock", "Win a timed game", stats?.timedWins >= 1],
    ["Club champion", "Reach ten wins", stats?.win >= 10]
  ];
}
function showVictory(status) {
  const banner = $("#victory");
  const won = status.over && status.winner === playerSide;
  banner.hidden = !won;
  if (!won) return;
  $("#victoryTitle").textContent = (status.type === "timeout" ? "Time victory" : "Checkmate") +
    " · " + (playerSide === "w" ? "White" : "Black") + " wins";
  $("#victoryDetail").textContent = unlocked.length ? "Earned · " + unlocked.join(" · ") :
    "You won in " + grades.length + (grades.length === 1 ? " move." : " moves.");
}
function updateRecap(status) {
  showVictory(status);
  $("#recap").hidden = !status.over;
  if (!status.over) return;
  $("#keyReview").hidden = !grades.length;
  if (!grades.length) {
    $("#matchResult").textContent = $("#turnLabel").textContent;
    $("#keyMove").textContent = "No moves to study yet.";
    return;
  }
  const accuracy = Math.round(100 * grades.filter(loss => loss < 100).length / grades.length);
  $("#matchResult").textContent = $("#turnLabel").textContent + " · " + accuracy + "% accuracy";
  const note = analyzeTurn(playGame, keyPly());
  $("#keyMove").textContent = "Move " + Math.ceil(keyPly() / 2) + " · " + describeMove(note.played) + ". " + note.reason;
}
$("#keyReview").onclick = () => {
  $("#reviewButton").click();
  showPosition(keyPly());
};

let activeSlot = "";
const libraryKey = () => activeSlot + ":library";
let library = [];
const themes = {
  safety:"King safety", mate:"Finishing mate", material:"Protecting pieces",
  capture:"Finding captures", threats:"Comparing threats"
};
function rememberGame(status) {
  if (!playGame.history.length) return;
  const ply = grades.length ? keyPly() : 0;
  const note = ply ? analyzeTurn(playGame,ply) : null;
  const theme = !note || note.sound ? null : note.theme === "safety" ? "safety"
    : note.theme === "mate" ? "mate" : note.reply?.captured ? "material"
    : note.alternative.captured ? "capture" : "threats";
  const entry = {
    control:clock ? {minutes:clock.minutes,bonus:clock.bonus} : null,
    version:1, level:$("#difficultySelect").value, credits:[], moves:line(playGame).map(notation),
    side:playerSide, date:new Date().toISOString().slice(0,10), timedOut:status.type==="timeout",
    result:!status.winner ? "Draw" : status.winner === playerSide ? "Win" : "Loss", ply, theme
  };
  library = [entry,...library].slice(0,20);
  saveLibrary();
}
function saveLibrary() {
  $("#clearDialog").close();
  try { localStorage.setItem(libraryKey(),JSON.stringify(library)); $("#libraryNote").textContent = ""; }
  catch { $("#libraryNote").textContent = "History changes are only available in this tab."; }
  renderHistory();
}
function loadHistory() {
  const saved = readSave(libraryKey());
  library = Array.isArray(saved) ? saved.slice(0,20).filter(e=>Array.isArray(e?.moves) && ["w","b"].includes(e.side)) : [];
  renderHistory();
}

function dismissHistory() {
  $("#clearDialog").close();
  $("#drill").close();
  $("#drillOptions").replaceChildren();
  $("#drillReview").onclick = null;
  if (reviewGame !== playGame) $("#reviewDialog").close();
}

window.addEventListener("storage", event => {
  if (event.key !== null && event.key !== libraryKey()) return;
  dismissHistory();
  loadHistory();
  $("#libraryNote").textContent = "History updated in another tab.";
});

$("#clearHistory").onclick = () => $("#clearDialog").showModal();
$("#keepHistory").onclick = () => $("#clearDialog").close();
$("#confirmClear").onclick = () => {
  $("#clearDialog").close();
  try {
    localStorage.removeItem(libraryKey());
  } catch {
    $("#libraryNote").textContent = "History could not be cleared. Check browser storage permissions.";
    return;
  }
  dismissHistory();
  library = [];
  renderHistory();
  $("#historyTitle").focus();
  $("#libraryNote").textContent = "Game history cleared. Your current board is unchanged.";
};

$("#exportHistory").onclick = () => {
  const games = [];
  for (const entry of library) {
    try {
      const game = restoreMatch(entry);
      const status = entry.timedOut ? flagResult(game,game.turn) : game.status();
      games.push(exportPGN(game,entry.side,status,entry));
    } catch { /* Keep exporting other valid games. */ }
  }
  if (games.length) downloadGames("Whit-the-Chess-history.pgn",games.join(""));
  const skipped = library.length - games.length;
  $("#libraryNote").textContent = skipped ? "Unreadable games skipped: " + skipped : "";
};

function openEntry(entry, practice = false) {
  let game;
  try { game = restoreMatch(entry); }
  catch { $("#libraryNote").textContent = "Could not replay this game."; return; }
  const result = entry.timedOut ? flagResult(game,game.turn) : game.status();
  if (!practice) { openReview(game,entry.side,result); return; }
  const ply = entry.ply;
  const note = analyzeTurn(game,ply);
  const dialog = $("#drill");
  const position = game.history[ply-1];
  renderBoard($("#drillBoard"),position.board,{reverse:entry.side === "b"});
  $("#drillPrompt").textContent = themes[entry.theme] + " · " + (entry.side === "b" ? "Black" : "White") + " to move";
  $("#drillFeedback").textContent = "Which move would you choose now?";
  const choices = [note.played,note.alternative];
  if (Math.random()<.5) choices.reverse();
  $("#drillOptions").replaceChildren(...choices.map(move => {
    const button = document.createElement("button");
    button.className = "action";
    button.textContent = describeMove(move);
    button.onclick = () => {
      const good = move === note.alternative;
      $("#drillFeedback").textContent = good ? "Coach’s pick! " + note.reason : "That was your original move. " + note.reason + " Try again.";
      if (good) {
        const after = new ChessGame();
        after.restore(position);
        after.move(move.from,move.to,move.promotion);
        renderBoard($("#drillBoard"),after.board,{lastMove:move,reverse:entry.side === "b"});
        entry.solved = true;
        saveLibrary();
        sound("success");
        $("#drillReview").focus();
        for (const option of $$("#drillOptions button")) option.disabled = true;
      }
    };
    return button;
  }));
  $("#drillReview").onclick = () => { dialog.close(); openReview(game,entry.side,result); showPosition(ply); };
  dialog.showModal();
}
$("#drillClose").onclick = () => $("#drill").close();
function renderHistory() {
  const list = $("#historyList");
  list.replaceChildren();
  $("#historyActions").hidden = !library.length;
  $("#historyTitle").textContent = "Game history · " + library.length;
  const counts = {};
  const drills = library.filter(entry => entry.theme && Object.hasOwn(themes,entry.theme) &&
    Number.isInteger(entry.ply) && entry.ply > 0 && entry.ply <= entry.moves.length);
  for (const {theme} of drills) counts[theme] = (counts[theme] || 0) + 1;
  const pick = drills.filter(e=>!e.solved).sort((a,b)=>counts[b.theme]-counts[a.theme])[0];
  $("#training").hidden = !pick;
  $("#training").onclick = pick ? () => openEntry(pick,true) : null;
  $("#training").textContent = pick ? "Practice · " + themes[pick.theme] + " (" + counts[pick.theme] + (counts[pick.theme] === 1 ? " game)" : " games)") : "";
  for (const entry of library) {
    const item = document.createElement("li");
    const replay = document.createElement("button");
    replay.className = "action wide";
    replay.textContent = entry.date + " · " + entry.result + " · " + (entry.side === "b" ? "Black" : "White") + (entry.timedOut ? " · Time" : "");
    replay.onclick = () => openEntry(entry);
    item.append(replay);
    if (drills.includes(entry)) {
      const drill = document.createElement("button");
      drill.className = "action wide";
      drill.textContent = (entry.solved ? "✓ Repeat · " : "Train · ") + themes[entry.theme];
      drill.onclick = () => openEntry(entry,true);
      item.append(drill);
    }
    list.append(item);
  }
}

let lastWritten = "";
let suspendSave = false;
let recorded = false, unlocked = [];

function writeMatch() {
  if (suspendSave || !activeSlot) return;
  const data = JSON.stringify({
    version:1, clock, playerSide, flipped, moves:line(playGame).map(notation), level:$("#difficultySelect").value,
    grades, activeTier, changedLevel, credits:[...creditedMoves], winAwarded, missionAwarded, recorded, unlocked,
    streak:whitCaptureStreak, visible:moveStory.length
  });
  if (data === lastWritten) return;
  try {
    localStorage.setItem(activeSlot, data);
    lastWritten = data;
    $("#matchSave").textContent = playGame.history.length ? "Saved on this device" : "";
  } catch {
    $("#matchSave").textContent = "Saving unavailable · keep this tab open";
  }
}

function openMatch() {
  const slot = slotFor(account.owner);
  if (activeSlot === slot) return;
  activeSlot = slot;
  guide.close();
  dismissHistory();
  $("#history").open = false;
  $("#libraryNote").textContent = "";
  loadHistory();
  $("#minutes").value = 5; $("#bonus").value = 3;
  $("#timeMode").value = "off"; $("#timeSettings").hidden = true;
  lastWritten = "";
  suspendSave = true;
  resetMatch();
  $("#matchSave").textContent = "";
  const data = readSave(slot);
  if (data) {
    try {
      playGame = restoreMatch(data);
      playerSide = data.playerSide === "b" ? "b" : "w";
      flipped = data.flipped ?? playerSide === "b";
      $("#sideChoice").value = playerSide;
      const c = data.clock;
      if (c && makeClock(c.minutes,c.bonus) && [c.w,c.b,c.since].every(n=>Number.isFinite(n) && n>=0)) {
        clock = {...c,done:playGame.status().over};
        $("#timeMode").value = "on";
        $("#timeSettings").hidden = false;
        $("#minutes").value = c.minutes;
        $("#bonus").value = c.bonus;
        if (!clock.done && c[playGame.turn] === 0) timeoutResult = flagResult(playGame,playGame.turn);
      }
      if (clock || playGame.history.length || playerSide === "b") {
        $("#difficultySelect").value = data.level;
        if (Number.isInteger(data.activeTier) && tiers[data.activeTier]) activeTier = data.activeTier;
        changedLevel = data.changedLevel === true;
        const count = playerMoves();
        grades = Array.from({length:count}, (_,i) =>
          Number.isFinite(data.grades?.[i]) ? data.grades[i] : analyzeTurn(playGame, i * 2 + firstPly(playerSide)).loss);
        for (const key of data.credits) creditedMoves.add(key);
        gameXP = creditedMoves.size;
        winAwarded = data.winAwarded === true;
        missionAwarded = data.missionAwarded === true;
        unlocked = victoryBadges(state.skills.matches).map(b=>b[0]).filter(name=>Array.isArray(data.unlocked) && data.unlocked.includes(name));
        recorded = data.recorded === true || playGame.status().over;
        whitCaptureStreak = Number.isInteger(data.streak) ? data.streak : 0;
        const moves = line(playGame);
        for (const move of moves) if (colorOf(move.piece) === playerSide) trackMission(move);
        moveStory = moves.slice(Math.max(0, moves.length - data.visible)).map(move =>
          ({ side:colorOf(move.piece) === playerSide ? "You" : "Whit", text:prettyMove(move) }));
        const ended = matchStatus().over;
        botThinking = !ended && playGame.turn !== playerSide;
        setCoach("♞", ended ? "Game complete" : "Welcome back!", ended
          ? "Review the final position or start a new game." : "Your moves are restored. Check the last move before you continue.");
        $("#matchSave").textContent = "Restored from this device";
        if (botThinking) scheduleReply();
      }
    } catch {
      $("#matchSave").textContent = "Could not restore this game. Start a new game to replace it.";
    }
  }
  renderPlay();
  suspendSave = false;
  checkClock();
}

function renderPlay() {
  renderBoard($("#playBoard"), playGame.board, { selected: playSelected, legal: playLegal, hint: playHint, lastMove: playGame.lastMove, onClick: playClick });
  const status = matchStatus();
  $("#startGuide").hidden = Boolean(clock && !status.over);
  $("#playTitle").textContent = status.over ? "Game complete" : botThinking ? "Coach Whit’s move" : "Your move, champion.";
  $("#playSide").textContent = "COACH MATCH · YOU PLAY " + (playerSide === "b" ? "BLACK" : "WHITE");
  showClock();
  const turnLabel = $("#turnLabel"), turnDot = $("#turnDot");
  if (status.over) { turnLabel.textContent = timeoutResult ? (!status.winner ? "Draw on time" : status.winner === playerSide ? "You won on time" : "Coach wins on time") : status.type === "checkmate" ? (status.winner === playerSide ? "You won!" : "Coach wins") : "Draw game"; turnDot.style.background = "#ff6b6b"; }
  else if (botThinking) { turnLabel.textContent = "Coach is thinking…"; turnDot.style.background = "#ffc947"; }
  else { turnLabel.textContent = playGame.turn === playerSide ? (status.type === "check" ? "Your king is in check!" : "Your turn") : "Coach's turn"; turnDot.style.background = playGame.turn === playerSide ? "#48c9a6" : "#ffc947"; }
  $("#undoButton").disabled = !!clock || playerMoves() === 0;
  $("#reviewButton").disabled = botThinking || !playGame.history.length || (!!clock && !status.over);
  renderMoveLog(); updateMissions(); updateRecap(status); showStats();
  writeMatch();
  const last = playGame.lastMove;
  if (last) announceChessStatus(`${colorOf(last.piece) === "w" ? "White" : "Black"} ${pieceName(last.piece)} from ${indexToSquare(last.from)} ${last.captured ? "captures on" : "to"} ${indexToSquare(last.to)}${last.promotion ? ", promoted to " + pieceName(last.promotion) : ""}. ${turnLabel.textContent}`);
  else announceChessStatus(turnLabel.textContent);
}

const promotionDialog = $("#promotion");
let pendingPromotion = null;
function choosePromotion(move) {
  pendingPromotion = move;
  $("#promotionTitle").textContent = "Promote on " + indexToSquare(move.to);
  for (const button of $$(".promotion-options button")) {
    const token = button.querySelector("span");
    const code = playerSide === "b" ? button.value.toLowerCase() : button.value;
    token.className = playerSide === "b" ? "black" : "white";
    token.textContent = pieceSymbol(code);
    addArtwork(token, code);
  }
  promotionDialog.showModal();
}
promotionDialog.addEventListener("cancel", () => { pendingPromotion = null; });
$("#cancelPromotion").onclick = () => {
  pendingPromotion = null;
  promotionDialog.close();
};
for (const button of $$(".promotion-options button")) {
  button.onclick = () => {
    const move = pendingPromotion;
    if (!move || !promotionDialog.open) return;
    pendingPromotion = null;
    promotionDialog.close();
    makePlayerMove({ ...move, promotion: button.value });
    $("#playBoard").querySelector('[data-index="' + move.to + '"]').focus({preventScroll:true});
  };
}

function playClick(index) {
  if (botThinking || playGame.turn !== playerSide || !checkClock() || matchStatus().over) return;
  const piece = playGame.board[index];
  if (playSelected !== null) {
    const move = playLegal.find(item => item.to === index);
    if (move) {
      if (move.promotion) choosePromotion(move);
      else makePlayerMove(move);
      return;
    }
  }
  if (piece && colorOf(piece) === playerSide) {
    playSelected = index; playLegal = playGame.moves(index); playHint = [];
    const targets = [...new Set(playLegal.map(m=>indexToSquare(m.to)))];
    coachForSelection(piece,targets.length); sound("select"); renderPlay();
    announceChessStatus(pieceName(piece)+" on "+indexToSquare(index)+(targets.length ? " can move to "+targets.join(", ") : " has no legal move"));
  } else { playSelected = null; playLegal = []; renderPlay(); }
}

let whitCaptureStreak = 0;
function whitReact(type) { document.dispatchEvent(new CustomEvent("whit:reaction", {detail:{type}})); }
function makePlayerMove(move) {
  if (!checkClock()) return;
  const at = Date.now();
  const before = playGame.board[move.to];
  const moved = playGame.move(move.from, move.to, move.promotion);
  if (!moved) return;
  grades.push(analyzeTurn(playGame, playGame.history.length).loss);
  const captured = Boolean(before || moved.enPassant);
  if (captured) { whitCaptureStreak += 1; whitReact(whitCaptureStreak === 3 ? "captureStreak" : "capture"); }
  else whitCaptureStreak = 0;
  if (moved.promotion) whitReact("promotion");
  sound(moved.promotion ? "promote" : moved.castle ? "castle" : captured ? "capture" : "move");
  passClock(playerSide, at);
  moveStory.push({ side: "You", text: prettyMove(moved) });
  const creditKey = playGame.history.length + ":" + moveCode(moved);
  if (gameXP < 20 && !creditedMoves.has(creditKey)) {
    creditedMoves.add(creditKey);
    gameXP += 1;
    awardXP(1, "Legal move");
  }
  trackMission(moved); playSelected = null; playLegal = []; playHint = [];
  const status = playGame.status();
  if (status.over) { finishGame(status); renderPlay(); return; }
  coachAfterMove(moved); botThinking = true; renderPlay();
  scheduleReply();
}

function scheduleReply() {
  const generation = matchGeneration;
  clearTimeout(botTimer);
  botTimer = setTimeout(() => { if (generation === matchGeneration && botThinking && playGame.turn !== playerSide) botMove(); }, 460);
}

function botMove() {
  botTimer = null;
  if (!botThinking || playGame.turn === playerSide || playGame.status().over) return;
  const level = tiers[effectiveTier()];
  if (fromDisk || !["force","jedi"].includes(level)) return finishReply(coachMove(playGame, level));
  const generation = matchGeneration;
  const complete = move => {
    if (generation !== matchGeneration) return;
    cancelReply();
    finishReply(move ?? coachMove(playGame, level));
  };
  try {
    searchWorker = new Worker(new URL("./search-worker.js", import.meta.url), { type:"module" });
    searchWorker.onmessage = event => complete(event.data);
    searchWorker.onerror = event => { event.preventDefault(); complete(); };
    searchWorker.onmessageerror = () => complete();
    botTimer = setTimeout(() => complete(), 8000);
    searchWorker.postMessage({ level, position:playGame.snapshot(),
      keys:playGame.history.map(entry => entry.positionKey) });
  } catch {
    complete();
  }
}

function finishReply(move) {
  if (!checkClock()) return;
  if (move) {
    const side = playGame.turn, at = Date.now();
    playGame.move(move.from, move.to, move.promotion); moveStory.push({ side: "Whit", text: prettyMove(move) });
    passClock(side,at);
    if (move.captured) whitCaptureStreak = 0;
    sound(playGame.inCheck() ? "check" : move.promotion ? "promote" : move.castle ? "castle" : move.captured ? "capture" : "move");
  }
  botThinking = false;
  const status = playGame.status();
  if (status.over) finishGame(status); else if (status.type === "check") setCoach("⚠️", "Check alert!", "Your king is attacked. Block the attack, capture the attacker, or move the king.");
  renderPlay();
}

function prettyMove(move) {
  const icon = pieceSymbol(move.piece);
  return `${icon} ${indexToSquare(move.from)} → ${indexToSquare(move.to)}${move.captured ? " ×" : ""}${move.castle ? " castle" : ""}${move.promotion ? " = " + pieceName(move.promotion) : ""}`;
}

function coachForSelection(piece, count) {
  const type = pieceName(piece);
  const tips = {
    pawn: "Pawns control the two diagonal squares ahead—even though they move straight.", knight: "Knights jump in an L and love central squares.",
    bishop: "Bishops need open diagonals. Scan all the way to the board's edge.", rook: "Rooks become strongest on open files with no pawns in the way.",
    queen: "Your queen is powerful. Check that a smaller piece cannot chase her after the move.", king: "Safety first. Never move your king onto an attacked square."
  };
  setCoach("🔎", `${count} legal ${count === 1 ? "move" : "moves"} for that ${type}`, tips[type]);
}

function coachAfterMove(move) {
  const destination = indexToSquare(move.to);
  if (move.promotion) setCoach("⭐", "Promoted to " + pieceName(move.promotion), "Look along the new piece’s lines of attack from " + destination + ". What can it threaten next?");
  else if (["d4","e4","d5","e5"].includes(destination)) setCoach("🎯", "Center control!", `${destination} is one of the four key center squares. Pieces placed there influence more of the board.`);
  else if (move.castle) setCoach("🏰", "King secured!", "Castling protects your king and brings a rook closer to the action. Two jobs with one move!");
  else if (move.captured) setCoach("⚔️", "Capture made", "Before celebrating a capture, check whether the capturing piece can be taken back.");
  else setCoach("🧠", "Good—now scan the board", "Ask what your opponent can check, capture, or threaten after your move.");
}

function setCoach(icon, title, text) {
  $("#coachMessage").innerHTML = `<span class="message-icon">${icon}</span><div><strong>${title}</strong><p>${text}</p></div>`;
}

function trackMission(move) {
  const to = indexToSquare(move.to);
  if (typeOf(move.piece) === "p" && (playerSide === "w" ? ["d4","e4"] : ["d5","e5"]).includes(to)) missions.center = true;
  if (["n","b"].includes(typeOf(move.piece)) && (playerSide === "w" ? move.from >= 56 : move.from < 8)) missions.develop = true;
  if (move.castle) missions.castle = true;
}

function updateMissions() {
  let done = 0;
  Object.entries(missions).forEach(([key, value]) => {
    const item = $(`[data-mission="${key}"]`); item.classList.toggle("done", value); item.querySelector("span").textContent = value ? "✓" : "○"; if (value) done += 1;
  });
  $("#missionProgress").textContent = `${done} / 3`;
  if (done === 3 && !missionAwarded && !suspendSave) { missionAwarded = true; awardXP(30, "Opening mission complete"); celebrate(); }
}

// Review reads the game's snapshots, independently of the clearable text log.
const reviewStep = $("#reviewStep");
function showPosition(step) {
  const count = reviewGame.history.length;
  const index = Math.max(0, Math.min(step, count));
  const position = reviewGame.history[index] ?? reviewGame;
  const move = position.lastMove;
  renderBoard($("#reviewBoard"), position.board, { lastMove: move });
  reviewStep.value = index;
  $("#reviewPrev").disabled = index === 0;
  $("#reviewNext").disabled = index === count;
  const description = move
    ? `${colorOf(move.piece) === "w" ? "White" : "Black"} ${pieceName(move.piece)} from ${indexToSquare(move.from)} ${move.captured ? "captures on" : "to"} ${indexToSquare(move.to)}${move.promotion ? ", promoted to " + pieceName(move.promotion) : ""}${move.castle ? ", castling" : ""}`
    : "Starting position";
  const label = `${index} of ${count} · ${description}`;
  reviewStep.setAttribute("aria-valuetext", label);
  $("#reviewStatus").textContent = label;
  showInsight(index);
}
$("#reviewButton").onclick = () => openReview(playGame,playerSide);
function openReview(game,side,result = matchStatus()) {
  reviewResult = result;
  reviewGame = game;
  reviewSide = side;
  reviewStep.max = reviewGame.history.length;
  showPosition(reviewGame.history.length);
  $("#reviewDialog").showModal();
  reviewStep.focus();
};
reviewStep.oninput = () => showPosition(reviewStep.valueAsNumber);
$("#reviewPrev").onclick = () => showPosition(reviewStep.valueAsNumber - 1);
$("#reviewNext").onclick = () => showPosition(reviewStep.valueAsNumber + 1);
$("#savePGN").onclick = () => downloadGames("Whit-the-Chess.pgn",exportPGN(reviewGame,reviewSide,reviewResult));
function downloadGames(filename,content) {
  const link = document.createElement("a");
  link.download = filename;
  link.href = URL.createObjectURL(new Blob([content], {type:"application/x-chess-pgn"}));
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
};
$("#reviewClose").onclick = () => $("#reviewDialog").close();

function renderMoveLog() {
  const log = $("#moveLog");
  if (!moveStory.length) { log.innerHTML = '<p class="empty-log">Your moves will appear here.</p>'; return; }
  log.innerHTML = moveStory.map((move, offset) => {
    const i = playGame.history.length - moveStory.length + offset;
    return `<span><b class="move-number">${Math.floor(i / 2) + 1}${i % 2 ? "…" : "."}</b> ${move.text}</span>`;
  }).join("");
  log.scrollTop = log.scrollHeight;
}

function finishGame(status) {
  if (!recorded) {
    recorded = true;
    rememberGame(status);
    const previous = victoryBadges(state.skills.matches);
    state.skills.matches = recordResult(state.skills.matches, status, grades, effectiveTier(),
      $("#difficultySelect").value === "adaptive" && !changedLevel, playerSide, !!clock);
    unlocked = victoryBadges(state.skills.matches).filter((b,i)=>b[2] && !previous[i][2]).map(b=>b[0]);
    renderPractice();
    saveProgress();
  }
  if (status.type === "timeout") {
    setCoach("⏱", "Time’s up", status.reason);
    if (status.winner === playerSide) { celebrate(); sound("success"); }
    return;
  }
  if (status.type === "checkmate" && status.winner === playerSide) { whitReact("checkmate"); setCoach("🏆", "Checkmate!", "You won by trapping the king. That's worth a big victory bonus!"); if (!winAwarded) { winAwarded = true; awardXP(50, "Game won"); } celebrate(); sound("success"); }
  else if (status.type === "checkmate") { whitReact("defeat"); setCoach("🤝", "Good game", "Coach Whit found checkmate. Review the last few moves, then try again—you get stronger every game."); }
  else setCoach("🤝", "Draw", status.reason || "Stalemate! The side to move has no legal move and is not in check.");
}

$("#hintButton").addEventListener("click", () => {
  if (botThinking || playGame.turn !== playerSide || !checkClock() || matchStatus().over) return;
  const move = bestMove(playGame, 2); if (!move) return;
  playHint = [move.from, move.to];
  const after = playGame.preview(move);
  const outcome = after.status();
  let reason = "Which squares does your " + pieceName(move.piece) + " control after this move?";
  if (outcome.type === "checkmate") reason = "This is checkmate. The king cannot escape, block, or capture its way out.";
  else if (outcome.over) reason = outcome.reason || "The opponent has no legal moves. This is stalemate.";
  else if (move.castle) reason = "Castling brings your rook into play and moves your king toward shelter.";
  else if (move.promotion) reason = "Choose the " + pieceName(move.promotion) + " when your pawn reaches the last rank.";
  else if (outcome.type === "check") reason = "This gives check. Which replies still keep the other king safe?";
  else if (move.captured) reason = "This takes a " + pieceName(move.captured) + ". Can another piece take yours in return?";
  setCoach("💡", `Try ${indexToSquare(move.from)} → ${indexToSquare(move.to)}${move.promotion ? " = " + pieceName(move.promotion) : ""}`, reason);
  renderPlay();
});

$("#undoButton").addEventListener("click", () => {
  if (botThinking) {
    cancelReply();
    botThinking = false;
  }
  document.dispatchEvent(new Event("whit:cancel"));
  $("#moveCredit").textContent = "";
  if (playGame.undo()) { let undone = 1; if (playGame.turn !== playerSide && playGame.history.length && playGame.undo()) undone += 1; whitCaptureStreak = 0; moveStory.splice(-undone);
    grades.length = playerMoves();
    Object.assign(missions, { center: false, develop: false, castle: false });
    for (const { lastMove } of [...playGame.history, playGame]) {
      if (lastMove && colorOf(lastMove.piece) === playerSide) trackMission(lastMove);
    }
    playSelected = null; playLegal = []; playHint = []; setCoach("↶", "Position restored", "Try a different plan and compare what changes."); renderPlay(); }
});

$("#newGameButton").addEventListener("click", newGame);
$("#clearLog").addEventListener("click", () => { moveStory = []; renderMoveLog(); writeMatch(); });
$("#themeToggle").addEventListener("click", () => { preferences.theme = preferences.theme === "dark" ? "light" : "dark"; savePreferences(); });
$("#pieceThemeSelect").addEventListener("change", event => { preferences.pieceTheme = event.target.value; savePreferences(); renderPlay(); renderOpenings(); renderChallenge(); });
$("#difficultySelect").addEventListener("change", event => { changedLevel ||= playGame.history.length > 0;
  preferences.difficulty = event.target.value;
  activeTier = state.skills.matches?.tier ?? 2;
  if (botThinking) { cancelReply(); scheduleReply(); }
  savePreferences(); writeMatch(); showStats(); showToast(`${event.target.selectedOptions[0].textContent} selected`); });

$("#flipBoard").onclick = () => { flipped = !flipped; renderPlay(); };
$("#timeMode").onchange = () => { $("#timeSettings").hidden = $("#timeMode").value === "off"; };
$("#startSetup").onclick = newGame;
function newGame() {
  if (!timeoutResult && !checkClock()) return;
  const timed = $("#timeMode").value === "on";
  if (timed && (!$("#minutes").reportValidity() || !$("#bonus").reportValidity())) {
    $(".setup").open = true;
    return;
  }
  const side = $("#sideChoice").value;
  $(".setup").open = false;
  resetMatch();
  if (timed) clock = makeClock($("#minutes").valueAsNumber,$("#bonus").valueAsNumber);
  playerSide = side;
  $("#sideChoice").value = side;
  flipped = side === "b";
  if (flipped) {
    botThinking = true;
    setCoach("♟", "You’re Black", "White moves first. Look for a way to challenge the center.");
    scheduleReply();
  }
  renderPlay();
}
function resetMatch() {
  clock = timeoutResult = null;
  playerSide = $("#sideChoice").value = "w";
  flipped = false;
  recorded = false;
  unlocked = [];
  grades = [];
  activeTier = state.skills.matches?.tier ?? 2;
  changedLevel = false;
  pendingPromotion = null;
  promotionDialog.close();
  $("#reviewDialog").close();
  $("#difficultySelect").value = preferences.difficulty;
  $("#moveCredit").textContent = "";
  winAwarded = false;
  missionAwarded = false;
  creditedMoves.clear();
  document.dispatchEvent(new Event("whit:cancel"));
  cancelReply();
  whitCaptureStreak = 0;
  playGame = new ChessGame(); playSelected = null; playLegal = []; playHint = []; moveStory = []; botThinking = false; gameXP = 0;
  Object.keys(missions).forEach(key => delete missions[key]); Object.assign(missions, { center: false, develop: false, castle: false });
  setCoach("🎯", "First mission: own the center!", "Try moving the pawn in front of your king or queen two squares. That opens paths for your bishops and queen.");
}

const walkthrough = [
  ["Claim the center","","e2e4","Select the pawn on e2, then choose e4. Dots show where it can move.","Your pawn controls d5 and f5. Your bishop on f1 can come out now."],
  ["Develop a knight","e2e4 e7e5","g1f3","White to move. Jump the knight from g1 to attack the pawn on e5.","The knight on f3 attacks e5 and helps you prepare to castle."],
  ["Castle your king","e2e4 e7e5 g1f3 b8c6 f1c4 f8c5","e1g1","White to move. Move your king two squares toward the rook on h1.","The rook moved too! You can’t castle out of, through or into check."],
  ["Stop a quick mate","e2e4 e7e5 d1h5 b8c6 f1c4","g7g6","You’re Black. The queen and bishop target f7. Block the queen’s path with a pawn that attacks her.","The pawn on g6 blocks the diagonal to f7 and attacks the queen."],
  ["Fork the queen",null,"e4c5","White to move. Find a knight jump that checks the king and attacks the queen.","From c5 the knight attacks e6 and d3. Once the king moves, take the queen."]
];
const guide = $("#guide"), guideBoard = $("#guideBoard");
let guideIndex, practiceGame, guideFrom, reveal;
function drawGuide(message, solved = false) {
  const code = walkthrough[guideIndex][2];
  const from = squareToIndex(code.slice(0,2)), to = squareToIndex(code.slice(2));
  renderBoard(guideBoard,practiceGame.board,{
    reverse:guideIndex === 3, selected:guideFrom, legal:guideFrom === null ? [] : practiceGame.moves(guideFrom),
    lastMove:solved ? practiceGame.lastMove : null,
    hint:!solved && (!guideIndex || reveal) ? [from,to] : [],
    onClick:solved ? null : guideClick
  });
  $("#guideText").textContent = message;
  $("#guideHint").disabled = solved;
  $("#guideNext").disabled = !solved;
  if (solved) $("#guideNext").focus();
  else if (!guideBoard.contains(document.activeElement)) {
    guideBoard.querySelector('[tabindex="0"]').tabIndex = -1;
    const target = guideBoard.querySelector('[data-index="'+from+'"]');
    target.tabIndex = 0;
    if (document.activeElement !== $("#guideStep")) target.focus({preventScroll:true});
  }
}
function guideClick(index) {
  const [, ,code,prompt,success] = walkthrough[guideIndex];
  const piece = practiceGame.board[index];
  if (guideFrom !== null) {
    const move = practiceGame.moves(guideFrom).find(m=>m.to === index);
    if (move) {
      if (moveCode(move) !== code) return drawGuide("That’s legal. Try the lesson goal. " + prompt);
      practiceGame.move(guideFrom,index);
      guideFrom = null;
      sound("success");
      return drawGuide(success,true);
    }
  }
  if (piece && colorOf(piece) === practiceGame.turn) {
    guideFrom = guideFrom === index ? null : index;
    const targets = guideFrom === null ? [] : practiceGame.moves(index).map(m=>indexToSquare(m.to));
    return drawGuide(guideFrom === null ? prompt : pieceName(piece) + " on " + indexToSquare(index) +
      (targets.length ? " can move to " + targets.join(", ") + "." : " has no legal move."));
  }
  drawGuide(guideFrom === null ? prompt : "That square isn’t available. " + prompt);
}
function beginStep(index) {
  guideIndex = index;
  guideFrom = null;
  reveal = false;
  const [title,line] = walkthrough[index];
  practiceGame = new ChessGame(line === null ? "8/8/P3k3/8/4N2K/3q4/8/8" : START);
  if (line) for (const move of line.split(" ")) practiceGame.move(move.slice(0,2),move.slice(2));
  $("#guideTitle").textContent = title;
  $("#guideStep").value = String(index);
  $("#guideNext").textContent = index === walkthrough.length-1 ? "Finish" : "Next →";
  drawGuide(walkthrough[index][3]);
  guide.scrollTop = 0;
}
walkthrough.forEach(([title],i)=>$("#guideStep").add(new Option((i+1)+" · "+title,i)));
$("#startGuide").onclick = () => {
  guide.showModal();
  beginStep(0);
  guideBoard.querySelector('[tabindex="0"]').focus();
};
$("#guideStep").onchange = event => beginStep(Number(event.target.value));
$("#guideClose").onclick = () => guide.close();
$("#guideNext").onclick = () => guideIndex === walkthrough.length-1 ? guide.close() : beginStep(guideIndex+1);
$("#guideHint").onclick = () => {
  reveal = true;
  guideFrom = null;
  const code = walkthrough[guideIndex][2];
  drawGuide("Try " + code.slice(0,2) + " to " + code.slice(2) + ".");
};

// Lessons
let activeLesson = 0;
let passedLesson = null;
const checks = [
  ["A white pawn on e4 can capture which enemy piece?", ["One on e5", "One on d5", "One on e3"], 1, "White pawns capture one square diagonally toward rank eight."],
  ["Which jump can a knight make from d4 on an empty board?", ["d6", "f6", "f5"], 2, "Two files right and one rank up makes an L."],
  ["A bishop starts on a dark square. Where can it finish?", ["Another dark square", "Only a light square", "Either color"], 0, "A diagonal step always stays on the same color."],
  ["Which rook move works on an empty board?", ["a1 to h8", "a1 to b3", "a1 to a8"], 2, "The rook follows a file or rank."],
  ["Which move can a queen make on an empty board?", ["d4 to f5", "d4 to g7", "d4 to e6"], 1, "The queen can follow the d4 to g7 diagonal."],
  ["Which square may a king move to?", ["A safe adjacent empty square", "A square attacked by a pawn", "A square beside the enemy king"], 0, "A king must stay out of attack, even when capturing."]
];

function renderCheck() {
  passedLesson = null;
  const [question, choices, answer, explanation] = checks[activeLesson];
  $("#lessonQuestion").textContent = question;
  $("#lessonResult").textContent = "";
  $("#lessonChoices").replaceChildren(...choices.map((label, index) => {
    const button = document.createElement("button");
    button.className = "action";
    button.textContent = label;
    button.onclick = () => {
      const correct = index === answer;
      passedLesson = correct ? activeLesson : null;
      $("#lessonResult").textContent = (correct ? "Correct! " : "Try again. ") + explanation;
      $("#completeLesson").disabled = !correct || state.lessons.includes(activeLesson);
      sound(correct ? "success" : "error");
    };
    return button;
  }));
}
function renderLessons() {
  $("#lessonList").innerHTML = lessons.map((lesson, i) => `<button class="lesson-button ${i === activeLesson ? "active" : ""}" data-lesson="${i}"><span class="mini-piece">${lesson.piece}</span><span><strong>${lesson.name}</strong><small>${lesson.time}</small></span><span class="check">${state.lessons.includes(i) ? "✓" : ""}</span></button>`).join("");
  $$('[data-lesson]').forEach(button => button.addEventListener("click", () => { activeLesson = Number(button.dataset.lesson); renderLessons(); $(`[data-lesson="${activeLesson}"]`).focus({preventScroll:true}); }));
  const lesson = lessons[activeLesson];
  $("#lessonPiece").textContent = lesson.piece; $("#lessonKicker").textContent = `LESSON ${activeLesson + 1} OF ${lessons.length}`; $("#lessonTitle").textContent = lesson.name; $("#lessonLead").textContent = lesson.lead;
  $("#lessonRules").innerHTML = lesson.rules.map(rule => `<div class="lesson-rule"><span>✦</span><p>${rule}</p></div>`).join("");
  renderCheck();
  const done = state.lessons.includes(activeLesson); $("#completeLesson").textContent = done ? "✓ Lesson complete" : "Complete quick check · +20 XP"; $("#completeLesson").classList.toggle("done", done); $("#completeLesson").disabled = true;
  updateProgressUI();
}

$("#completeLesson").addEventListener("click", () => {
  if (passedLesson !== activeLesson || state.lessons.includes(activeLesson)) return;
  state.lessons.push(activeLesson); awardXP(20, "Lesson complete"); celebrate(); sound("success"); renderLessons();
});

// Strategy lab
let activeStrategyCategory = "opening", activeOpening = 0, openingStep = 0, openingGame = new ChessGame();
function newStrategyGame(strategy = openings[activeOpening]) { return new ChessGame(strategy.startFen || START); }
function selectOpening(index) { activeOpening = index; openingStep = 0; openingGame = newStrategyGame(); renderOpenings(); }
function renderOpenings() {
  const opening = openings[activeOpening];
  const filtered = openings.map((item, index) => ({ item, index })).filter(({ item }) => item.category === activeStrategyCategory);
  const categoryNames = { opening: "Openings", middlegame: "Middlegames", endgame: "Endgames" };
  $$('[data-strategy]').forEach(button => {
    const count = openings.filter(item => item.category === button.dataset.strategy).length;
    button.textContent = `${categoryNames[button.dataset.strategy]} (${count})`;
  });
  $("#openingMenu").innerHTML = filtered.map(({ item, index }) => `<button class="opening-choice ${index === activeOpening ? "active" : ""}" data-opening="${index}"><strong>${item.name}</strong><small>${item.level}</small></button>`).join("");
  $$('[data-opening]').forEach(button => button.addEventListener("click", () => selectOpening(Number(button.dataset.opening))));
  renderBoard($("#openingBoard"), openingGame.board, { lastMove: openingGame.lastMove });
  $("#openingFamily").textContent = opening.family; $("#openingName").textContent = opening.name;
  $("#openingCounter").textContent = openingStep ? `Move ${openingStep} / ${opening.moves.length}` : "Start";
  const note = opening.steps[openingStep] || opening.steps.at(-1); $("#openingMoveTitle").textContent = note[0]; $("#openingExplanation").textContent = note[1]; $("#openingPlan").textContent = opening.plan; $("#openingWatch").textContent = opening.watch;
  $("#openingPrev").disabled = openingStep === 0; $("#openingNext").disabled = openingStep === opening.moves.length;
  $("#openingNext").textContent = openingStep === opening.moves.length - 1 ? "Finish lesson →" : "Next move →";
}

$("#openingNext").addEventListener("click", () => {
  const opening = openings[activeOpening]; if (openingStep >= opening.moves.length) return;
  const code = opening.moves[openingStep]; openingGame.move(code.slice(0,2), code.slice(2,4)); openingStep += 1; sound("move"); renderOpenings();
  if (openingStep === opening.moves.length) {
    const key = 100 + activeOpening; if (!state.lessons.includes(key)) { state.lessons.push(key); awardXP(25, `${opening.name} explored`); celebrate(); }
  }
});
$("#openingPrev").addEventListener("click", () => { if (!openingStep) return; openingStep -= 1; openingGame = newStrategyGame(); for (let i = 0; i < openingStep; i += 1) { const code = openings[activeOpening].moves[i]; openingGame.move(code.slice(0,2), code.slice(2,4)); } renderOpenings(); });
$("#openingReset").addEventListener("click", () => selectOpening(activeOpening));
$$('[data-strategy]').forEach(button => button.addEventListener("click", () => {
  activeStrategyCategory = button.dataset.strategy;
  $$('[data-strategy]').forEach(item => item.classList.toggle("active", item === button));
  activeOpening = openings.findIndex(item => item.category === activeStrategyCategory);
  selectOpening(activeOpening);
}));

// Challenge arcade
let daily = dailyPuzzle();
function reviews() { return dueReviews(state.skills, unlockedPuzzles()); }
function renderPractice() {
  const record = state.skills.daily;
  const done = record?.last === dayNumber();
  const streak = record?.last >= dayNumber() - 1 ? record.streak : 0;
  $("#dailyTitle").textContent = dailyPuzzle().name;
  $("#dailyProgress").textContent = [done ? "Solved today" : "Mate in one", streak + "-day streak", "Resets at 00:00 UTC"].join(" · ");
  $("#dailyStart").textContent = done ? "Replay" : "Play +15 XP";
  const count = reviews().length;
  $("#reviewCount").textContent = count ? count + (count === 1 ? " puzzle to review" : " puzzles to review")
    : state.puzzles.length + " of " + puzzles.length + " tactics solved";
  $("#practiceStart").textContent = count ? "Review" : "Practice";
  const badges = [
    ...victoryBadges(state.skills.matches),
    ["First steps", "Pass a piece lesson", state.lessons.some(i => i < lessons.length)],
    ["Piece expert", "Pass all six piece lessons", lessons.every((_,i) => state.lessons.includes(i))],
    ["Pattern spotter", "Solve three different tactics", state.puzzles.length >= 3],
    ["Pathfinder", "Finish five Piece Quests", state.skills.pieceQuest >= 5],
    ["Daily rhythm", "Solve Daily Mate three days in a row", record?.best >= 3],
    ["Strategist", "Explore ten strategy lines", state.lessons.filter(i => i >= 100).length >= 10]
  ];
  $("#badgeCount").textContent = "Achievements · " + badges.filter(b => b[2]).length + " / " + badges.length;
  $("#badgeList").innerHTML = badges.map(([title, goal, earned]) =>
    `<li class="${earned ? "earned" : ""}"><strong>${earned ? "✓ " : ""}${title}</strong>${goal}${earned ? " · Earned" : ""}</li>`).join("");
}

function refreshPractice() {
  if (challengeMode === "daily" && daily.day !== dayNumber()) resetChallenge();
  renderPractice();
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshPractice(); });
function enterPractice(mode) {
  setChallengeMode(mode);
  $("#challengeBoard").querySelector('[tabindex="0"]')?.focus();
}
$("#dailyStart").onclick = () => enterPractice("daily");
$("#practiceStart").onclick = () => {
  puzzleTheme = "all";
  const available = unlockedPuzzles();
  puzzleIndex = reviews()[0] ?? available.find(item => !state.puzzles.includes(item.index))?.index
    ?? available[(available.findIndex(item => item.index === puzzleIndex) + 1) % available.length].index;
  enterPractice("puzzles");
};
let challengeMode = "puzzles", puzzleIndex = 0, puzzleGame = new ChessGame(puzzles[0].fen), puzzleSelected = null, puzzleLegal = [];
let coordinateTarget = "e4", valuePiece = "N", quest = null;

function playerLevel() { return Math.floor((state.xp || 0) / 100) + 1; }
function unlockedPuzzles() { return puzzles.map((puzzle, index) => ({ puzzle, index })).filter(({ puzzle }) => puzzle.minLevel <= playerLevel()); }

let puzzleTheme = "all";
const pageSize = 6;
function puzzleChoices() {
  return unlockedPuzzles().filter(({puzzle}) => puzzleTheme === "all" || (puzzle.theme ?? "starter") === puzzleTheme);
}

function renderLibrary(available, puzzle) {
  const current = available.findIndex(item => item.index === puzzleIndex);
  const start = Math.floor(current / pageSize) * pageSize;
  const group = available.slice(start, start + pageSize);
  const themes = ["starter", ...collections.map(item => item[0])];
  $("#challengeContent").innerHTML = `
    <label class="library-filter">Training set
      <select id="puzzleTheme">
        <option value="all">All sets</option>
        ${themes.map(t => `<option value="${t}">${t === "starter" ? "Foundations" : t}</option>`).join("")}
      </select>
    </label>
    <p class="profile-copy">${unlockedPuzzles().length} of ${puzzles.length} unlocked · Level ${playerLevel()}</p>
    <div class="puzzle-list">${group.map(({puzzle:p,index:i},j) => `<button class="puzzle-choice ${i===puzzleIndex?"active":""}" aria-current="${i===puzzleIndex}" data-puzzle="${i}"><span>${p.name}</span><b>${state.puzzles.includes(i) ? "✓" : start + j + 1}</b></button>`).join("")}</div>
    <div class="library-controls">
      <button class="action" id="setBack" aria-label="Previous six puzzles" ${start ? "" : "disabled"}>←</button>
      <span>${start+1}–${start+group.length} of ${available.length}</span>
      <button class="action" id="setForward" aria-label="Next six puzzles" ${start+group.length >= available.length ? "disabled" : ""}>→</button>
    </div>
    <button class="action wide" id="puzzleHint">💡 Give me a clue</button>`;
  $("#puzzleTheme").value = puzzleTheme;
  $("#puzzleTheme").onchange = event => {
    puzzleTheme = event.target.value;
    puzzleIndex = puzzleChoices()[0].index;
    resetChallenge();
    $("#puzzleTheme").focus({preventScroll:true});
  };
  function select(index) {
    puzzleIndex = index;
    resetChallenge();
    $("#challengeBoard [tabindex='0']").focus();
  }
  $("#setBack").onclick = () => select(available[start-pageSize].index);
  $("#setForward").onclick = () => select(available[start+pageSize].index);
  $$("[data-puzzle]").forEach(button => button.onclick = () => select(Number(button.dataset.puzzle)));
  $("#puzzleHint").onclick = () => feedback("💡", "Clue", puzzle.hint);
}

function setChallengeMode(mode) {
  challengeMode = mode;
  $$("#challengeTabs button").forEach(button => {
    button.classList.toggle("active", button.dataset.mode === mode);
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  });
  $("#nextChallenge").textContent = mode === "daily" ? "Back to tactics" : "Next challenge →";
  $("#nextChallenge").style.display = mode === "puzzles" || mode === "daily" ? "block" : "none";
  resetChallenge();
}

function resetChallenge() {
  if (challengeMode === "daily") {
    daily = dailyPuzzle();
    puzzleGame = new ChessGame(daily.fen);
  }
  puzzleSelected = null; puzzleLegal = [];
  if (challengeMode === "puzzles") {
    const available = puzzleChoices();
    if (!available.some(item => item.index === puzzleIndex)) puzzleIndex = available[0].index;
    puzzleGame = new ChessGame(puzzles[puzzleIndex].fen);
  }
  if (challengeMode === "quest") quest = generateQuest();
  if (challengeMode === "coordinates") coordinateTarget = randomSquare();
  if (challengeMode === "values") valuePiece = ["P","N","B","R","Q"][Math.floor(Math.random()*5)];
  feedback("🧠", "Take your time.", challengeMode === "puzzles" ? "Look for checks, captures, and threats—in that order." : "Every attempt trains your board vision."); renderChallenge();
}

function renderChallenge() {
  const board = Array(64).fill(null);
  if (challengeMode === "daily") {
    $("#challengeKicker").textContent = "DAILY MATE · " + daily.name;
    $("#challengePrompt").textContent = daily.prompt;
    $("#challengeTimer").textContent = "∞";
    renderBoard($("#challengeBoard"), puzzleGame.board, { selected: puzzleSelected, legal: puzzleLegal, lastMove: puzzleGame.lastMove, onClick: puzzleClick });
    $("#challengeContent").innerHTML = '<span class="eyebrow">COACH WHIT</span><p>Find a check that leaves no safe reply. You can try as often as you like.</p><button class="action wide" id="dailyHint">Give me a clue</button>';
    $("#dailyHint").onclick = () => feedback("💡", "Clue", daily.hint);
  } else if (challengeMode === "puzzles") {
    const puzzle = puzzles[puzzleIndex], available = puzzleChoices();
    $("#challengeKicker").textContent = `LEVEL ${puzzle.difficulty} TACTIC · ${available.findIndex(item => item.index === puzzleIndex) + 1} OF ${available.length}`; $("#challengePrompt").textContent = puzzle.prompt; $("#challengeTimer").textContent = "∞";
    renderBoard($("#challengeBoard"), puzzleGame.board, { selected: puzzleSelected, legal: puzzleLegal, lastMove: puzzleGame.lastMove, onClick: puzzleClick });
    renderLibrary(available, puzzle);
  } else if (challengeMode === "quest") {
    const legal = questMoves(quest.index, quest.piece, quest.board).map(to => ({ to, captured: quest.board[to] }));
    $("#challengeKicker").textContent = `PIECE QUEST · LEVEL ${playerLevel()}`; $("#challengePrompt").textContent = `Guide the ${pieceName(quest.piece)} to ${indexToSquare(quest.target)}.`; $("#challengeTimer").textContent = `${quest.movesLeft} moves`;
    renderBoard($("#challengeBoard"), quest.board, { legal, target: quest.target, onClick: questClick });
    $("#challengeContent").innerHTML = `<span class="difficulty-tag">DIFFICULTY ${quest.difficulty}</span><div class="quest-piece-card"><span class="quest-icon">${pieceSymbol(quest.piece)}</span><span><strong>${pieceName(quest.piece)[0].toUpperCase()+pieceName(quest.piece).slice(1)} Quest</strong><small>Target: ${indexToSquare(quest.target)}</small></span></div><p>${quest.instructions}</p><div class="mini-stat"><span>Moves remaining</span><b>${quest.movesLeft}</b></div><div class="mini-stat"><span>Other pieces</span><b>${quest.blockers}</b></div><button class="action wide" id="resetQuest" style="margin-top:15px">↻ New random board</button>`;
    $("#resetQuest").addEventListener("click", resetChallenge);
  } else if (challengeMode === "coordinates") {
    $("#challengeKicker").textContent = "SQUARE SPRINT"; $("#challengePrompt").textContent = `Tap square ${coordinateTarget}.`; $("#challengeTimer").textContent = "⌖";
    renderBoard($("#challengeBoard"), board, { onClick: coordinateClick });
    $("#challengeContent").innerHTML = `<span class="eyebrow">BOARD VISION</span><h2>Find ${coordinateTarget}</h2><p>Files are letters a–h. Ranks are numbers 1–8. White's lower-left corner is a1.</p><div class="mini-stat"><span>Target file</span><b>${coordinateTarget[0]}</b></div><div class="mini-stat"><span>Target rank</span><b>${coordinateTarget[1]}</b></div>`;
  } else {
    board[squareToIndex("d4")] = valuePiece;
    $("#challengeKicker").textContent = "PIECE POINTS"; $("#challengePrompt").textContent = `How many points is a ${pieceName(valuePiece)} usually worth?`; $("#challengeTimer").textContent = "★";
    renderBoard($("#challengeBoard"), board);
    $("#challengeContent").innerHTML = `<span class="eyebrow">MATERIAL MATH</span><h2>${pieceSymbol(valuePiece)} ${pieceName(valuePiece)}</h2><p>Choose the standard teaching value.</p><div class="value-options">${[1,3,5,9].map(v=>`<button data-value="${v}">${v} ${v===1?"point":"points"}</button>`).join("")}</div>`;
    $$('[data-value]').forEach(button => button.addEventListener("click", () => valueClick(Number(button.dataset.value))));
  }
}

function puzzleClick(index) {
  if (challengeMode === "daily" && daily.day !== dayNumber()) {
    refreshPractice();
    feedback("⭐", "New daily puzzle", "The day changed. Try this fresh position.");
    return;
  }
  if (puzzleGame.turn !== "w") return;
  const piece = puzzleGame.board[index];
  if (puzzleSelected !== null) {
    const move = puzzleLegal.find(item => item.to === index);
    if (move) {
      const isDaily = challengeMode === "daily";
      const puzzle = isDaily ? daily : puzzles[puzzleIndex];
      const correct = isDaily ? isMate(puzzleGame, move) : moveCode(move) === puzzle.answer || isMate(puzzleGame, move);
      if (!isDaily) recordPractice(state.skills, puzzleIndex, correct);
      state.skills.tactics ||= { attempts: 0, correct: 0 };
      state.skills.tactics.attempts += 1;
      let reward = 0;
      if (correct) {
        state.skills.tactics.correct += 1;
        whitReact("puzzle");
        puzzleGame.move(move.from, move.to);
        sound("success");
        if (isDaily) {
          if (finishDaily(state.skills, daily.day)) reward = 15;
        } else if (!state.puzzles.includes(puzzleIndex)) {
          state.puzzles.push(puzzleIndex);
          reward = 30;
        }
        const mate = puzzleGame.status().type === "checkmate";
        feedback("🏆", mate ? "Checkmate!" : "Knight fork!", mate
          ? "The king cannot escape, capture the attacker or block the check."
          : "The king must answer the check, leaving the queen under attack.");
      } else {
        sound("error");
        feedback("↶", "Good try—look again", puzzle.hint);
      }
      if (reward) { awardXP(reward, isDaily ? "Daily mate" : "Puzzle solved"); celebrate(); }
      else { saveProgress(); renderPractice(); showStats(); }
      puzzleSelected = null; puzzleLegal = []; renderChallenge(); return;
    }
  }
  if (piece && colorOf(piece) === "w") { puzzleSelected = index; puzzleLegal = puzzleGame.moves(index); sound("select"); renderChallenge(); }
}

function generateQuest() {
  const level = playerLevel();
  const available = level < 2 ? ["N","R"] : level < 4 ? ["N","R","B","Q"] : ["N","R","B","Q","K","P"];
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const piece = available[Math.floor(Math.random() * available.length)];
    const board = Array(64).fill(null);
    let index = Math.floor(Math.random() * 64);
    if (piece === "P") index = 24 + Math.floor(Math.random() * 32);
    board[index] = piece;
    const blockers = Math.min(3 + Math.floor(level / 2), 10);
    const enemyPieces = ["p","n","b","r"];
    for (let i = 0; i < blockers; i += 1) {
      let spot = Math.floor(Math.random() * 64), guard = 0;
      while (board[spot] && guard++ < 80) spot = Math.floor(Math.random() * 64);
      if (!board[spot]) board[spot] = Math.random() < .48 ? "P" : enemyPieces[Math.floor(Math.random() * enemyPieces.length)];
    }
    const steps = Math.min(1 + Math.floor(level / 2), 3);
    let cursor = index, target = null;
    for (let step = 0; step < steps; step += 1) {
      const choices = questMoves(cursor, piece, board).filter(to => !board[to]);
      if (!choices.length) break;
      target = choices[Math.floor(Math.random() * choices.length)]; cursor = target;
    }
    if (target !== null && target !== index) {
      const instructions = ({ N:"Jump in an L shape. Other pieces cannot block a knight.", R:"Travel in straight lines, but stop when another piece blocks the road.", B:"Stay on your diagonal color and look for open lanes.", Q:"Combine rook roads and bishop diagonals to find the cleanest route.", K:"Move one square at a time and choose the safest path.", P:"Move forward into empty squares and capture only on a diagonal." })[piece];
      return { piece, board, index, start: index, target, movesLeft: Math.max(steps, 2), difficulty: Math.min(5, 1 + Math.floor(level / 2)), blockers, instructions };
    }
  }
  const fallbackBoard = Array(64).fill(null); fallbackBoard[squareToIndex("b1")] = "N";
  return { piece:"N", board:fallbackBoard, index:squareToIndex("b1"), start:squareToIndex("b1"), target:squareToIndex("e5"), movesLeft:3, difficulty:1, blockers:0, instructions:"Jump in an L shape. Other pieces cannot block a knight." };
}

function questMoves(from, piece, board) {
  const row = Math.floor(from / 8), col = from % 8, moves = [];
  const add = (r,c) => { if (r<0||r>7||c<0||c>7) return false; const to=r*8+c, target=board[to]; if (!target || colorOf(target)==="b") moves.push(to); return !target; };
  const slide = dirs => dirs.forEach(([dr,dc]) => { let r=row+dr,c=col+dc; while(r>=0&&r<8&&c>=0&&c<8){ if(!add(r,c)) break; r+=dr;c+=dc; } });
  if (piece === "N") [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]].forEach(([dr,dc])=>add(row+dr,col+dc));
  if (piece === "B") slide([[-1,-1],[-1,1],[1,-1],[1,1]]);
  if (piece === "R") slide([[-1,0],[1,0],[0,-1],[0,1]]);
  if (piece === "Q") slide([[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]]);
  if (piece === "K") [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]].forEach(([dr,dc])=>add(row+dr,col+dc));
  if (piece === "P") {
    if (row>0 && !board[(row-1)*8+col]) moves.push((row-1)*8+col);
    [-1,1].forEach(dc=>{ const r=row-1,c=col+dc; if(r>=0&&c>=0&&c<8&&board[r*8+c]&&colorOf(board[r*8+c])==="b") moves.push(r*8+c); });
  }
  return moves;
}

function questClick(index) {
  if (!quest || quest.index === quest.target || quest.movesLeft <= 0) return;
  const legal = questMoves(quest.index, quest.piece, quest.board);
  if (!legal.includes(index)) { sound("error"); feedback("↶", "That piece can't move there", quest.instructions); return; }
  quest.board[quest.index] = null; quest.board[index] = quest.piece; quest.index = index; quest.movesLeft -= 1; sound("move");
  if (index === quest.target) {
    state.skills.pieceQuest = (state.skills.pieceQuest || 0) + 1;
    awardXP(10 + quest.difficulty * 3, `${pieceName(quest.piece)} Quest complete`); celebrate();
    feedback("⭐", "Perfect route!", "A new board with a different piece is coming next."); renderChallenge();
    const finished = quest;
    setTimeout(() => { if (challengeMode === "quest" && finished === quest) { quest = generateQuest(); renderChallenge(); } }, 1200); return;
  }
  if (quest.movesLeft <= 0) { sound("error"); feedback("↻", "Out of moves", "Try a different route or generate a fresh board."); }
  renderChallenge();
}

function coordinateClick(index) {
  if (indexToSquare(index) === coordinateTarget) { sound("success"); awardXP(5, "Square found"); feedback("🎯", "Bullseye!", `${coordinateTarget} is exactly right. Here's another one.`); coordinateTarget = randomSquare(); renderChallenge(); }
  else { sound("error"); feedback("⌖", "Check the edges", `Find file ${coordinateTarget[0]} first, then rank ${coordinateTarget[1]}.`); }
}

function valueClick(value) {
  const answer = ({ p:1,n:3,b:3,r:5,q:9 })[typeOf(valuePiece)];
  if (value === answer) { sound("success"); awardXP(5, "Material math"); feedback("★", "Correct!", `${pieceName(valuePiece)[0].toUpperCase()+pieceName(valuePiece).slice(1)} = ${answer} ${answer===1?"point":"points"}. A new piece is ready.`); valuePiece = ["P","N","B","R","Q"][Math.floor(Math.random()*5)]; renderChallenge(); }
  else { sound("error"); feedback("🧮", "Not quite", "Pawn 1 · Knight 3 · Bishop 3 · Rook 5 · Queen 9."); }
}

function feedback(icon, title, text) { $("#challengeFeedback").innerHTML = `<span>${icon}</span><div><strong>${title}</strong><p>${text}</p></div>`; }
function randomSquare() { return `${FILES[Math.floor(Math.random()*8)]}${Math.floor(Math.random()*8)+1}`; }

$$('#challengeTabs button').forEach(button => button.addEventListener("click", () => setChallengeMode(button.dataset.mode)));
$("#nextChallenge").addEventListener("click", () => {
  if (challengeMode === "daily") return setChallengeMode("puzzles");
  if (challengeMode === "puzzles") {
    const available = puzzleChoices();
    const current = available.findIndex(item => item.index === puzzleIndex);
    puzzleIndex = reviews().find(i => i !== puzzleIndex && available.some(item => item.index === i)) ?? available[(current + 1) % available.length].index;
  }
  resetChallenge();
});

async function startApp() {
  loadPreferences(); loadProgress(); updateSoundButton(); openMatch(); renderLessons(); renderOpenings(); renderChallenge();
  if (fromDisk) {
    $("#profileButton").disabled = true;
    $("#profileButton").title = "Local play only. Account sync requires the hosted game.";
    return;
  }
  await restoreRemoteSession();
  await handleAccountLink();
}

startApp();

function networkStatus() {
  $("#offlineNotice").hidden = navigator.onLine;
}
networkStatus();
window.addEventListener("online", () => {
  networkStatus();
  if (account.owner && !conflict) restoreRemoteSession();
});
window.addEventListener("offline", networkStatus);
if (!fromDisk && "serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).catch(() => {
    // Storage restrictions must never prevent a normal online match.
    console.warn("Offline play is unavailable in this browser.");
  });
}
