// Each move has a coaching cue. A suffix distinguishes different plans for the same move.
const cues = {
  e2e4: "The e-pawn controls d5 and frees the f1 bishop.",
  e7e5: "Black puts a pawn in the center and controls d4.",
  g1f3: "The knight covers d4 and e5, clearing g1 for castling.",
  b8c6: "The knight adds pressure on d4 and guards e5.",
  f1c4: "The bishop aims at f7 and clears f1 for castling.",
  g8f6: "The knight controls e4 and d5 from f6.",
  e1g1: "White tucks the king behind the pawns and brings the rook to f1.",
  f6e4: "Black takes the e4 pawn and puts the knight deep in White’s half.",
  d2d4: "White takes central space and controls e5.",
  e4d6: "The knight attacks the c4 bishop and guards f7.",
  c4b3: "The bishop retreats but keeps f7 in sight.",
  e5d4: "Black captures on d4 and clears e5 for the pieces behind it.",
  f8c5: "The bishop controls d4 and looks toward f2.",
  c2c3: "White prepares to back up a pawn on d4.",
  c3d4: "White recaptures and builds a pair of central pawns.",
  c5b4: "Black gives check before White can castle.",
  d7d5: "Black stakes a claim in the center and controls e4.",
  c2c4: "White uses a wing pawn to challenge d5.",
  e7e6q: "Black declines the gambit and reinforces d5 with a pawn.",
  b1c3: "The knight helps control d5 and e4.",
  c1g5: "The bishop pins the f6 knight to the queen on d8. If it moves, White can take the queen.",
  f8e7p: "The bishop steps between knight and queen, breaking the pin and clearing f8.",
  e2e3: "White reinforces d4 and opens a path for the f1 bishop.",
  e8g8: "Black moves the king to safety and brings the rook to f8.",
  b8d7: "The b8 knight backs up f6 and supports a future ...c5. Both knights could reach d7, so the notation includes the b-file.",
  d5c4: "Black accepts the pawn and gives up control of e4.",
  e2e3r: "White clears the f1 bishop’s path through e2 and d3 to c4.",
  e7e6: "Black controls d5 and opens the f8 bishop’s diagonal.",
  f1c4r: "The bishop takes the pawn on c4. Material is level and White has developed a piece.",
  c7c5: "Black challenges d4 from the flank.",
  a7a6: "Black controls b5 and prepares a possible pawn advance there.",
  f1b5: "White attacks the knight defending e5. The pawn on d7 still shields the king.",
  f8b4n: "The bishop pins the knight to the king. With d2 empty, moving the knight would expose a check.",
  e7e5a: "Black challenges the d4 knight with a pawn and leaves d5 as a potential outpost.",
  e7e5i: "Black strikes at the d4 pawn. If White pushes d5, the center closes.",
  c2c4q: "White offers the c-pawn to draw Black’s d-pawn away from the center.",
  g8f6a: "The knight attacks e4. White can develop the b1 knight to defend it.",
  a7a6r: "The pawn attacks the bishop on b5. White can retreat or trade on c6.",
  b1c3s: "The knight develops with an attack on the queen. Black has to spend time moving it.",
  e7e6n: "Black opens the path to b4. A knight on c3 could be pinned there.",
  d2d4i: "White opens a route for the c1 bishop and attacks e5 while the black king is still in the center.",
  b5a4: "White keeps the bishop and maintains pressure on c6.",
  f8e7: "Black clears f8 for castling.",
  f1e1: "The rook guards e4 so White can prepare a central advance.",
  b7b5: "Black gains queenside space and pushes the bishop back.",
  a4b3: "The bishop changes diagonals and now aims at f7.",
  d7d6: "The d-pawn controls e5 and frees the c8 bishop.",
  b5c6: "White trades a bishop to damage Black’s pawn structure.",
  d7c6: "Black accepts doubled c-pawns and opens the d-file for the queen.",
  f7f6: "Black holds e5 with a pawn but takes away the knight’s usual square.",
  f3d4: "The knight recaptures on d4 and controls c6.",
  c1f4: "The bishop reaches f4 before e3 shuts its diagonal.",
  c2c3l: "The c-pawn reinforces d4 and gives the queen access to c2.",
  b1d2: "This knight can support a later push to e4.",
  f8d6: "The bishop points toward h2 and clears f8 for castling.",
  f8d6l: "Black offers a trade of bishops on f4. The queen on d8 guards d6.",
  c8f5: "The bishop gets outside the pawn chain before Black plays ...e6.",
  c5d4: "Black trades the c-pawn for White’s central d-pawn.",
  c1e3: "The bishop supports d4 and clears c1.",
  g7g6: "Black makes a home for the bishop on g7.",
  f8g7: "The bishop takes the long diagonal toward a1.",
  f1e2: "The bishop clears the way for White to castle.",
  f2f3: "White holds e4 with a pawn so the c1 bishop can develop freely.",
  e4e5: "White gains space and restricts the f6 square.",
  f6d7: "The knight retreats and attacks the advanced pawn on e5.",
  f2f4s: "The pawn controls e5 and gains kingside space.",
  d8b6: "The queen eyes b2 and adds pressure along the diagonal to d4.",
  c7c6: "Black reinforces the d5 square with a pawn.",
  d5e4: "Black exchanges in the center and opens the d-file for the queen.",
  c3e4: "The knight recaptures and controls d6 and f6.",
  e4g3: "White moves the attacked knight with a threat to the bishop.",
  f5g6: "The bishop escapes and keeps the diagonal toward c2.",
  h2h4: "White advances the h-pawn to disrupt Black’s kingside.",
  h7h6: "After h5, the bishop will have h7 as a retreat square.",
  c6c5: "Black challenges the base of White’s pawn chain on d4.",
  d8f6: "The queen joins the attack on d4 and looks toward f2.",
  g8e7: "Black supports c6 and prepares to castle without moving the queen.",
  d4c6: "White trades knights to disrupt Black’s queenside pawns.",
  b7c6: "Black recaptures and gains control of d5.",
  d8e7: "The queen pins the advanced pawn to White’s king.",
  f2f4: "White offers a pawn to challenge e5 and open lines for attack.",
  f4e5: "White takes e5 and attacks the knight on f6.",
  d1h5: "The queen and bishop threaten mate on f7.",
  f8b4: "The bishop attacks the knight on c3, reducing White’s influence over e4.",
  d2d3: "White protects e4 and opens the c1 bishop’s diagonal.",
  e4d5: "White trades pawns and draws Black’s queen into the center.",
  d8d5: "The queen recovers the pawn but becomes a target for Nc3.",
  d5d8: "Black retreats to safety at the cost of development time.",
  d5a5: "The queen escapes and lines up with the king on e1.",
  f1d3: "White develops the bishop toward the kingside and covers e4.",
  b8a6: "The knight prepares to jump to c5 without blocking the c-pawn.",
  a2a4: "White prevents Black from easily holding c4 with ...b5.",
  c4d5: "White trades a wing pawn for a central pawn.",
  c6d5: "Black restores a pawn on d5 and opens the c-file.",
  g2g3: "White clears g2 for the bishop.",
  f6d5: "Black recaptures with a knight in the center.",
  f1g2: "The bishop develops on the long diagonal toward a8.",
  d5b6: "The knight escapes the bishop’s attack and controls c4.",
  e5f4: "Black accepts the gambit, gaining a pawn while White can develop.",
  g1f3k: "The knight prevents a queen check on h4.",
  g7g5: "Black protects f4 but loosens the king’s shelter.",
  g5g4: "Black attacks the knight instead of waiting for a pawn trade.",
  f3e5: "The knight takes a central post and attacks g4.",
  d1c2: "The queen prepares to recapture on c3 without doubling pawns.",
  a2a3: "White asks the b4 bishop to retreat or trade.",
  b4c3: "Black gives up the bishop to remove a defender of e4.",
  c2c3q: "The queen recaptures and keeps the pawns intact.",
  f7f5: "Black controls e4 at the cost of weakening the king’s diagonal.",
};

function course(name, family, level, question, plan, lines) {
  const variations = lines.map(([label, sequence, takeaway]) => {
    const keys = sequence.split(" ");
    return { label, takeaway, moves:keys.map(key => key.slice(0,4)), notes:keys.map(key => cues[key]) };
  });
  return { category:"opening", name, family, level, question, plan, variations };
}

// Keep the original order. Saved lesson IDs are based on the combined list index.
const courses = [
  course("Italian Game", "OPEN GAME", "Friendly & attacking",
    "How does White react when Black takes e4? Compare that with the line where White prepares d4 first.",
    "Aim the bishop at f7. Compare a quick castle with a pawn push through the center.", [
      ["Two Knights","e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 e1g1 f6e4 d2d4i e4d6 c4b3 e5d4","White can use the open e-file to challenge the king on e8."],
      ["Giuoco Piano","e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d4 e5d4 c3d4 c5b4","A block on d2 can answer the check and develop a piece."],
    ]),
  course("Queen's Gambit", "QUEEN'S PAWN", "Space & pressure",
    "Does Black keep the pawn on d5 or take on c4? Follow the path of White’s bishop in each case.",
    "Offer the c-pawn to draw Black away from d5. Watch which white bishop comes out first in each line.", [
      ["Declined · Bishop pin","d2d4 d7d5 c2c4q e7e6q b1c3 g8f6 c1g5 f8e7p e2e3 e8g8 g1f3 b8d7","White can bring the f1 bishop to d3 and castle. Watch for a trade on c4."],
      ["Accepted · Pawn recovery","d2d4 d7d5 c2c4q d5c4 g1f3 g8f6 e2e3r e7e6 f1c4r c7c5 e1g1 a7a6","The bishop recovered the pawn. Black can now gain time with ...b5."],
    ]),
  course("Ruy Lopez", "OPEN GAME", "Classic & strategic",
    "Could a white knight take e5 safely after the exchange? Check what Black’s queen could attack from d4.",
    "Put pressure on the knight defending e5. Decide whether to keep your bishop or trade it for a change in pawn structure.", [
      ["Closed · Keep the bishop","e2e4 e7e5 g1f3 b8c6 f1b5 a7a6r b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6","White can prepare d4 with c3 and give the bishop a retreat on c2."],
      ["Exchange · Double the pawns","e2e4 e7e5 g1f3 b8c6 f1b5 a7a6r b5c6 d7c6 e1g1 f7f6 d2d4 e5d4 f3d4","White has a central knight. Black can open lines for the bishop pair."],
    ]),
  course("London System", "QUEEN'S PAWN", "Steady & simple",
    "Which bishops can get outside their own pawn chains before the center closes?",
    "Get the c1 bishop out before e3. Build a triangle with d4, e3 and c3.", [
      ["Classic triangle","d2d4 d7d5 g1f3 g8f6 c1f4 e7e6 e2e3 c7c5 c2c3l b8c6 b1d2 f8d6l","If the bishops trade on d6, Black can recapture with the queen."],
      ["Matching bishops","d2d4 d7d5 g1f3 g8f6 c1f4 c7c5 e2e3 b8c6 c2c3l c8f5 b1d2 e7e6","Black got the bishop outside the pawn chain too. Look for a knight jump to e5."],
    ]),
  course("Sicilian Defense", "BLACK DEFENSE", "Sharp & exciting",
    "After ...Nf6 attacks e4, which white piece comes to its defense?",
    "Trade the c-pawn for White’s d-pawn. Compare a queenside expansion with a bishop on the long diagonal.", [
      ["Najdorf","e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6a b1c3 a7a6 c1e3 e7e5a","The pawn attacks d4. Find a safe retreat for the knight, such as b3."],
      ["Dragon","e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6a b1c3 g7g6 c1e3 f8g7","White can support e4 with f3 and prepare Qd2. Black is ready to castle."],
    ]),
  course("King's Indian", "INDIAN DEFENSE", "Bold counterattack",
    "Which white piece or pawn protects e4? How does that affect the g1 knight?",
    "Let White build a center. Castle and strike at d4 with ...e5.", [
      ["Classical center","d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5i","White can castle or push d5. A closed center often shifts play to the wings."],
      ["Sämisch","d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 f2f3 e8g8 c1e3 e7e5i","The f-pawn holds e4 but occupies the knight’s usual square. Try developing via e2."],
    ]),
  course("French Defense", "BLACK DEFENSE", "Solid counterplay",
    "Which side attacks d4, and how can the other side bring in another defender?",
    "Challenge the pawn chain at d4. Compare developing the knight first with gaining space right away.", [
      ["Classical · Steinitz","e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 e4e5 f6d7 f2f4s c7c5 g1f3 b8c6","Black attacks d4 twice. White can add a defender with Be3."],
      ["Advance","e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3l b8c6 g1f3 d8b6","The queen eyes b2 as well as d4. Check both targets before moving the c1 bishop."],
    ]),
  course("Caro-Kann Defense", "BLACK DEFENSE", "Reliable & clear",
    "Where can Black’s light-squared bishop go before ...e6 blocks it?",
    "Support d5 with the c-pawn so the c8 bishop can get out before ...e6.", [
      ["Classical bishop","e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6 h2h4 h7h6","The bishop can escape to h7 if White plays h5."],
      ["Advance","e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 g1f3 e7e6 f1e2 c6c5","White has more space. Black attacks its foundation on d4."],
    ]),
  course("Scotch Game", "OPEN GAME", "Direct & active",
    "Count the attackers and defenders of the central knight. What changes after a trade?",
    "Open the center early. See how Black can attack either d4 or e4.", [
      ["Classical · Bishop pressure","e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 f8c5 c1e3 d8f6 c2c3l g8e7","Count three attackers on d4. White has a bishop, queen and pawn defending it."],
      ["Schmidt · Exchange","e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4c6 b7c6 e4e5 d8e7","The queen pins e5 to the king. White can break that pin with Qe2."],
    ]),
  course("Vienna Game", "OPEN GAME", "Creative attack",
    "How do the moves f4 and Bc4 create different threats?",
    "Bring the b1 knight out first. Look for the right moment to open lines or attack f7.", [
      ["Vienna Gambit","e2e4 e7e5 b1c3 g8f6 f2f4 d7d5 f4e5 f6e4 g1f3 f8e7","Development matters more than holding e5. Look for a timely d3."],
      ["Bishop development","e2e4 e7e5 b1c3 g8f6 f1c4 f6e4 d1h5 e4d6 c4b3 b8c6","Black covered f7 with the knight. White can use the queen to put pressure on e5."],
    ]),
  course("Four Knights Game", "OPEN GAME", "Balanced development",
    "Which bishop can pin a knight once the d-pawn moves?",
    "Develop both knights. Compare keeping the center closed with opening it by playing d4.", [
      ["Spanish Four Knights","e2e4 e7e5 g1f3 b8c6 b1c3 g8f6 f1b5 f8b4 e1g1 e8g8 d2d3 d7d6","Both kings are safe. White can break the symmetry by pinning the f6 knight with Bg5."],
      ["Scotch Four Knights","e2e4 e7e5 g1f3 b8c6 b1c3 g8f6 d2d4 e5d4 f3d4 f8b4 d4c6 b7c6","The b4 bishop ties the c3 knight to the king. White can defend e4 with Bd3."],
    ]),
  course("Scandinavian Defense", "BLACK DEFENSE", "Immediate challenge",
    "How many times has Black’s queen moved by the time White plays d4?",
    "Challenge e4 on the first turn. Decide where the queen belongs when the knight attacks it.", [
      ["Queen retreat","e2e4 d7d5 e4d5 d8d5 b1c3s d5d8 d2d4 g8f6 g1f3 c7c6 f1c4 c8f5","White can castle now. Black developed the bishop before playing ...e6."],
      ["Queen on a5","e2e4 d7d5 e4d5 d8d5 b1c3s d5a5 d2d4 g8f6 g1f3 c7c6 f1c4 c8f5","The queen pins the c3 knight once d2 is clear. Castling breaks the pin."],
    ]),
  course("Pirc Defense", "HYPERMODERN", "Invite then strike",
    "How does moving the f-pawn affect the safety of White’s king?",
    "Let White occupy the center and prepare a counterattack with the g7 bishop.", [
      ["Classical setup","e2e4 d7d6 d2d4 g8f6 b1c3 g7g6 g1f3 f8g7 f1e2 e8g8 e1g1 e7e5","White can maintain the tension or gain space with d5."],
      ["Austrian Attack","e2e4 d7d6 d2d4 g8f6 b1c3 g7g6 f2f4s f8g7 g1f3 e8g8 f1d3 b8a6","The knight can head for c5. White should check the safety of d4 before pushing e5."],
    ]),
  course("Slav Defense", "QUEEN'S GAMBIT", "Solid and active",
    "If Black takes c4, how could a pawn on b5 help Black keep it?",
    "Use the c-pawn to defend d5 while keeping the c8 bishop free. Compare two ways to trade pawns.", [
      ["Main line · Recover c4","d2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4 a2a4 c8f5 e2e3r e7e6 f1c4r","White stopped ...b5 before recovering the pawn. Both sides can prepare to castle."],
      ["Exchange","d2d4 d7d5 c2c4 c7c6 c4d5 c6d5 b1c3 g8f6 g1f3 b8c6 c1f4 c8f5","The pawns mirror each other. White can play e3 with the bishop already free."],
    ]),
  course("English Opening", "FLANK OPENING", "Flexible pressure",
    "Which knight can support a central pawn break? Check whether the g2 bishop has a clear path.",
    "Use the c-pawn and the bishop on g2 to influence the center from a distance.", [
      ["Reversed Dragon","c2c4 e7e5 b1c3 g8f6 g2g3 d7d5 c4d5 f6d5 f1g2 d5b6 g1f3 b8c6","White can castle. Watch how the g2 bishop comes to life when the f3 knight moves."],
      ["Symmetrical","c2c4 c7c5 b1c3 b8c6 g2g3 g7g6 f1g2 f8g7 g1f3 g8f6 e1g1 e8g8","With both kings safe, White can use the extra tempo to strike with d4."],
    ]),
  course("King's Gambit", "OPEN GAME", "Brave attack",
    "Who controls the diagonal from c5 to g1 after the f-pawn moves?",
    "Offer the f-pawn to attack e5. Check the diagonal toward your own king before you commit.", [
      ["Accepted · Classical","e2e4 e7e5 f2f4 e5f4 g1f3k g7g5 h2h4 g5g4 f3e5 g8f6","Watch the loose pawns on both sides. White can reinforce the knight with d4."],
      ["Declined · Bishop defense","e2e4 e7e5 f2f4 f8c5 g1f3 d7d6 b1c3 g8f6 f1c4 b8c6","The c5 bishop attacks g1 and stops White castling short. Try d3 to prepare Be3."],
    ]),
  course("Nimzo-Indian Defense", "INDIAN DEFENSE", "Pin and control",
    "If the bishop takes the knight on c3, what could White recapture with?",
    "Pin the knight on c3. See how White can protect the center or avoid doubled pawns.", [
      ["Rubinstein","d2d4 g8f6 c2c4 e7e6n b1c3 f8b4n e2e3 e8g8 f1d3 d7d5 g1f3 c7c5","The bishop still pins c3. White can castle to free the knight."],
      ["Classical · Queen recapture","d2d4 g8f6 c2c4 e7e6n b1c3 f8b4n d1c2 e8g8 a2a3 b4c3 c2c3q d7d5","White kept the pawn structure intact. Black uses the extra time to fight for the center."],
    ]),
  course("Dutch Defense", "BLACK DEFENSE", "Kingside ambition",
    "What squares can White use when Black’s pawns advance?",
    "Control e4 with the f-pawn. Compare a bishop on g7 with a wall of pawns on light squares.", [
      ["Leningrad","d2d4 f7f5 g2g3 g8f6 f1g2 g7g6 g1f3 f8g7 e1g1 e8g8 c2c4 d7d6","Black can prepare ...e5. White can challenge that plan with Nc3."],
      ["Stonewall","d2d4 f7f5 g2g3 g8f6 f1g2 e7e6 g1f3 d7d5 e1g1 c7c6 c2c4 f8d6","The pawns control e4 but leave e5 weak. A white knight could settle there."],
    ]),
];

export const strategies = [
  ...courses.slice(0, 10),
  {
    category: "middlegame", name: "Knight Outpost", family: "PIECE ACTIVITY", level: "Build a permanent home", startFen: "r3k3/pp6/1P6/3N4/8/8/P7/4K3 w - - 0 1", moves: ["d5c7","e8d7","c7a8"],
    plan: "Place a knight where enemy pawns cannot chase it, especially near the center.", watch: "An outpost matters only when the knight has useful targets from that square.",
    steps: [["A powerful outpost", "The knight on d5 already controls key squares."],["Fork from c7", "The knight checks the king and attacks the rook on a8. The b6 pawn protects c7."],["Force a response", "The king must move out of check."],["Take the rook","Nxa8 wins the rook. Look for a route back to safety."]]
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
    category: "middlegame", name: "Create a Pin", family: "TACTICAL PRESSURE", level: "Limit a defender", startFen: "4k3/4n3/3K4/8/8/8/8/4R3 w - - 0 1", moves: ["e1e7","e8f8"],
    plan: "Attack a piece that cannot move without exposing something more valuable behind it.", watch: "Always verify that the pinned piece truly cannot move or counterattack.",
    steps: [["Line up the targets", "The knight stands between the rook and king."],["Capture with check", "The rook removes the pinned defender and attacks the king."],["The king retreats", "The white king on d6 protects the rook, so Black cannot recapture."]]
  },
  {
    category: "endgame", name: "King Opposition", family: "KING & PAWN", level: "Control the doorway", startFen: "8/4k3/8/8/4K3/4P3/8/8 w - - 0 1", moves: ["e4e5","e7d7","e5f6"],
    plan: "Face the enemy king with one square between you to control its route.", watch: "Whose turn it is changes whether opposition helps or hurts.",
    steps: [["Kings become fighters", "In the endgame, the king should move toward the center."],["Take opposition", "Ke5 places the kings face-to-face with one square between."],["Yield ground", "Black gives up the e-file by stepping to d7."],["Walk through","White enters on f6 and can lead the e-pawn forward."]]
  },
  {
    category: "endgame", name: "The Rule of the Square", family: "PAWN RACE", level: "Calculate without counting", startFen: "8/8/8/8/P7/8/7k/K7 w - - 0 1", moves: ["a4a5","h2g3","a5a6"],
    plan: "Imagine a square from the pawn to the promotion rank. A king outside it cannot catch the pawn without help.", watch: "Remember to account for whose turn it is and a pawn's initial two-square move.",
    steps: [["Draw the invisible square", "The pawn's distance from promotion defines the catching zone."],["Run", "White starts the race."],["Chase", "The king heads toward the square."],["Keep going", "The pawn stays ahead and threatens promotion."]]
  },
  {
    category: "endgame", name: "Queen Ladder Mate", family: "BASIC CHECKMATE", level: "Shrink the box", startFen: "7k/8/8/8/8/8/4Q3/R5K1 w - - 0 1", moves: ["a1a7","h8g8","e2e8"],
    plan: "Use the rook to seal the seventh rank and the queen to deliver mate on the eighth.", watch: "Check that the king cannot capture either attacker.",
    steps: [["Build a wall", "Two long-range pieces can cover adjacent ranks."],["Seal the seventh", "Ra7 cuts off g7 and h7."],["Only one escape", "The king must move to g8."],["Ladder mate", "Qe8# attacks the entire back rank. The rook guards every exit."]]
  },
  {
    category: "endgame", name: "Promote the Pawn", family: "PAWN ENDGAME", level: "Finish the race", startFen: "7k/P7/8/8/8/8/8/7K w - - 0 1", moves: ["a7a8"],
    plan: "Escort a passed pawn to the final rank and promote—usually to a queen.", watch: "Sometimes promoting to a rook or knight avoids stalemate or creates a tactic.",
    steps: [["One step away", "A pawn reaching the farthest rank must become another piece."],["Promotion", "The pawn becomes a queen and the winning plan becomes much easier."]]
  },
  ...courses.slice(10),
  {
    category: "middlegame", name: "Rook on the Seventh", family: "ROOK ACTIVITY", level: "Invade the back line", startFen: "6k1/7p/8/8/8/8/4R3/6K1 w - - 0 1", moves: ["e2e7","g8f8","e7h7"],
    plan: "Invade the seventh rank to attack pawns and restrict the enemy king.", watch: "Check that the rook has an escape route before it grabs pawns.",
    steps: [["The seventh-rank dream", "A rook can attack pawns sideways while trapping the king behind them."],["Invade", "Re7 enters with threats."],["The king steps away", "Black steps away and leaves h7 unguarded."],["Collect the target", "Rxh7 wins the pawn from the side."]]
  },
  {
    category: "middlegame", name: "The Skewer", family: "TACTICAL PRESSURE", level: "Attack through the king", startFen: "6kq/8/8/8/8/8/8/R5K1 w - - 0 1", moves: ["a1a8","g8f7","a8h8"],
    plan: "Attack a valuable piece through the king; when the king moves, capture what was behind it.", watch: "A skewer works only if the attacking piece survives after taking the second target.",
    steps: [["King first, treasure second", "The king stands in front of the queen on the eighth rank."],["Check along the rank", "Ra8 forces the king to move."],["Leave the queen behind", "The king escapes but cannot carry the queen with it."],["Win the queen", "Rxh8 completes the skewer."]]
  },
  {
    category: "middlegame", name: "Discovered Attack", family: "TACTICAL PRESSURE", level: "Uncover a hidden line", startFen: "4k3/8/8/8/8/8/4B3/4R1K1 w - - 0 1", moves: ["e2b5","e8f8"],
    plan: "Move one piece away to reveal an attack from the piece behind it.", watch: "Choose a useful square for the moving piece so both parts of the discovery matter.",
    steps: [["A rook waits behind", "The bishop blocks the rook's view of the king."],["Move with purpose", "Bb5 uncovers the e-file and adds bishop pressure."],["The king must answer", "The discovered check gains a free tempo."]]
  },
  {
    category: "middlegame", name: "Double the Rooks", family: "ROOK ACTIVITY", level: "Build a battery", startFen: "6k1/8/8/8/8/8/8/R2R2K1 w - - 0 1", moves: ["d1d8","g8f7","a1d1"],
    plan: "Place both rooks on the same open file so they protect each other and multiply pressure.", watch: "Make sure the front rook has room; doubled rooks can become awkward if blocked.",
    steps: [["Two rooks, one road", "The d-file is clear and ready for a battery."],["Lead with tempo", "Rd8 checks the king."],["Force the king away", "Black leaves the back rank."],["Bring the partner", "Rad1 doubles the rooks on the open file."]]
  },
  {
    category: "middlegame", name: "Create a Passed Pawn", family: "PAWN STRATEGY", level: "Use a pawn break", startFen: "4k3/8/8/3pK3/2P5/8/8/8 w - - 0 1", moves: ["c4d5","e8d7","d5d6"],
    plan: "Use a pawn capture or break to remove the pawn that blocks your runner.", watch: "Calculate whether the new passed pawn can be blockaded before exchanging.",
    steps: [["Break the barrier", "The black d-pawn is the only pawn stopping White's c-pawn from transforming."],["Capture toward freedom", "cxd5 removes the blocker and creates a passed pawn."],["Approach the runner", "The king moves closer."],["Advance with purpose", "The king on e5 protects d6. Black can block the pawn but cannot take it."]]
  },
  {
    category: "middlegame", name: "Improve the Worst Piece", family: "PIECE ACTIVITY", level: "Upgrade the whole team", startFen: "6k1/7p/8/8/2P5/8/N7/6K1 w - - 0 1", moves: ["a2c3","g8f7","c3d5"],
    plan: "Find the piece doing the least and route it toward a useful central square.", watch: "Do not force tactics when a quiet improving move makes every future plan stronger.",
    steps: [["The rim needs a rescue", "The knight on a2 controls very little."],["Head inward", "Nc3 opens several useful routes."],["The king centralizes", "Black also improves a piece."],["Reach the outpost", "The c4 pawn supports the knight on d5, where it controls eight squares."]]
  },
  {
    category: "middlegame", name: "Use the Bishop Pair", family: "PIECE ACTIVITY", level: "Open both diagonals", startFen: "4k3/8/8/8/8/2B2B2/8/4K3 w - - 0 1", moves: ["f3c6","e8f7","c3d4"],
    plan: "In open positions, aim the two bishops at opposite color complexes so escape squares disappear.", watch: "Bishops need open lines; avoid locking both behind your own pawns.",
    steps: [["Two colors covered", "The bishops can work together across the whole board."],["Check from afar", "Bc6+ uses the long diagonal."],["The king sidesteps", "Black searches for a safer square."],["Centralize the partner", "Bd4 controls a second family of squares."]]
  },
  {
    category: "middlegame", name: "Queen and Knight Team", family: "KING ATTACK", level: "Cover every escape", startFen: "6k1/5ppp/8/6NQ/8/8/8/6K1 w - - 0 1", moves: ["h5f7","g8h8","f7f8"],
    plan: "Combine the queen's long range with the knight's unusual jumps near the king.", watch: "A queen attack without support can turn into lost material; keep the knight close.",
    steps: [["A dangerous duo", "The knight covers squares the queen cannot safely occupy alone."],["Enter with check", "Qxf7+ combines the queen's reach with nearby knight pressure."],["The king retreats", "The king retreats to h8 behind its own pawns."],["Finish the attack","Qf8# covers g8. The pawns on g7 and h7 block the other exits."]]
  },
  {
    category: "middlegame", name: "Centralize the Queen", family: "COORDINATION", level: "Connect both wings", startFen: "6k1/8/8/8/8/8/3Q4/6K1 w - - 0 1", moves: ["d2d5","g8f8","d5a8"],
    plan: "A centralized queen can switch between both wings and create threats in several directions.", watch: "Central queens are powerful but can be chased; verify that enemy pieces cannot gain tempo.",
    steps: [["One square, many jobs", "The queen is ready to improve from a quiet square."],["Take the center", "Qd5 controls ranks, files, and diagonals."],["The king reacts", "Black tries to reduce the checking ideas."],["Switch wings", "Qa8 demonstrates how quickly a queen can change targets."]]
  },
  {
    category: "endgame", name: "Rook Checkmate", family: "BASIC CHECKMATE", level: "Build the final wall", startFen: "7k/8/6K1/8/8/8/8/R7 w - - 0 1", moves: ["a1a8"],
    plan: "Use your king to cover the escape rank, then let the rook deliver the final check.", watch: "A rook cannot mate alone; bring the king close enough to control escape squares.",
    steps: [["The king does the quiet work", "White's king controls h7 and g7."],["Close the last door", "Ra8 is checkmate because the black king has nowhere legal to go."]]
  },
  {
    category: "endgame", name: "Key Squares", family: "KING & PAWN", level: "Lead the pawn home", startFen: "8/4k3/8/3KP3/8/8/8/8 w - - 0 1", moves: ["d5c6","e7d8","e5e6"],
    plan: "Move the king onto a key square in front of the pawn so promotion can be forced.", watch: "Pushing the pawn too early can surrender opposition and turn a win into a draw.",
    steps: [["King before pawn", "The king should lead when the path is contested."],["Reach a key square", "Kc6 steps ahead and to the side of the pawn."],["Black gives ground", "The defending king is pushed backward."],["Advance safely", "e6 follows because the king already controls the route."]]
  },
  {
    category: "endgame", name: "Outside Passed Pawn", family: "PAWN ENDGAME", level: "Stretch the defender", startFen: "8/8/4k3/P6P/8/8/8/6K1 w - - 0 1", moves: ["a5a6","e6e7","h5h6"],
    plan: "Use a faraway passed pawn to pull the enemy king away from the other side of the board.", watch: "Choose the pawn that creates the greatest distance for the defending king.",
    steps: [["Two wings, one king", "Black cannot chase both pawns at once."],["Send the decoy", "a6 demands attention far from the h-pawn."],["The king chooses a route", "Black starts moving, but distance matters."],["Run on the other wing", "h6 creates a second promotion threat."]]
  },
  {
    category: "endgame", name: "Triangulation", family: "KING MANEUVER", level: "Lose a move on purpose", startFen: "8/3k4/8/2PK4/8/8/8/8 w - - 0 1", moves: ["d5c4","d7c6","c4d4","c6d7","d4d5"],
    plan: "Use a three-square king route to return to a useful area with the opponent to move.", watch: "Triangulation changes the move order; first confirm that every square remains safe.",
    steps: [["Tempo is a resource", "Sometimes you want the same position with the other player to move."],["Start the triangle", "Kc4 keeps the pawn safe."],["Block the pawn","Black occupies c6 to stop the advance."],["Second corner","Kd4 still protects c5."],["Back to d7","Black returns to keep White out of d6."],["Complete the triangle","Kd5 restores the starting position with Black to move. White has the opposition."]]
  },
  {
    category: "endgame", name: "Rook Behind the Pawn", family: "ROOK ENDGAME", level: "Support from behind", startFen: "6k1/8/3P4/8/8/8/8/R5K1 w - - 0 1", moves: ["a1d1","g8f7","d6d7"],
    plan: "Place the rook behind your passed pawn so its support grows as the pawn advances.", watch: "Against an enemy passer, the same rule applies: get your rook behind it when possible.",
    steps: [["The rook belongs behind", "From behind, the rook supports every forward step."],["Line up the file", "Rd1 takes the ideal supporting position."],["The king approaches", "Black tries to blockade."],["Advance with backup", "d7 is protected from behind and threatens promotion."]]
  },
  {
    category: "endgame", name: "Protected Rook Pawn", family: "PAWN ENDGAME", level: "Guard the last push", startFen: "5k2/p7/6KP/8/8/8/8/1B6 w - - 0 1", moves: ["h6h7","f8e8","h7h8"],
    plan: "Keep the h-pawn protected on h7 and check that the enemy king cannot capture the new queen.", watch: "A bishop that guards h7 cannot also guard h8. Always check the promotion square.",
    steps: [["The bishop guards the pawn", "The bishop protects h7 along its long diagonal."],["Push with support", "h7 is safe from the king."],["The king steps away", "The bishop guards h7 and Black cannot reach h8 in time."],["Promote", "h8=Q+ promotes with check. The king on e8 is too far away to capture."]]
  },
  {
    category: "endgame", name: "Knight Stops Promotion", family: "MINOR-PIECE ENDGAME", level: "Find the stopping square", startFen: "7k/8/8/8/1N6/p7/8/7K b - - 0 1", moves: ["a3a2","b4c2","a2a1","c2a1"],
    plan: "Route the knight to a square that controls the promotion square, even when the pawn looks too far ahead.", watch: "Knights are slow over long distances, so calculate the exact route before the pawn advances.",
    steps: [["The pawn is almost home", "Black needs only two pushes to promote."],["Advance", "a2 creates an urgent threat."],["Find the forked route", "Nc2 controls a1 just in time."],["Promotion happens", "The pawn becomes a queen, but only briefly."],["Capture the new queen", "Nxa1 removes the promoted piece."]]
  },
  {
    category: "endgame", name: "Cut Off the King", family: "ROOK ENDGAME", level: "Build a fence", startFen: "7k/8/8/8/8/8/2R5/6K1 w - - 0 1", moves: ["c2c7","h8g8","c7c8"],
    plan: "Use the rook to prevent the king from crossing a rank or file, then improve your own king.", watch: "Keep enough distance that the enemy king cannot attack your rook with tempo.",
    steps: [["Rooks make fences", "A rook can deny an entire rank from far away."],["Build the barrier", "Rc7 confines the king to the back rank."],["The king searches", "Black has only limited squares."],["Check from a safe distance", "Rc8+ gives check but releases the seventh rank. Look for Black’s escape."]]
  },
  {
    category: "endgame", name: "Shoulder the King", family: "KING MANEUVER", level: "Win the race", startFen: "8/2k5/8/4KP2/8/8/8/8 w - - 0 1", moves: ["e5d5","c7b6","f5f6"],
    plan: "Use your king to block the enemy king's shortest route while your pawn advances.", watch: "Do not shoulder so far that you abandon the pawn you are trying to promote.",
    steps: [["Kings can block paths", "The white king can make Black take the long way around."],["Step into the lane", "Kd5 claims important approach squares."],["Black is pushed aside", "The defending king loses time."],["Advance the passer", "f6 moves while the king keeps the route controlled."]]
  }
];
