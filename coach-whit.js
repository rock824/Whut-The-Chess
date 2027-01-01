// Coach Whit: additive UI, no personal photos or private assets in this repository.
const tips = [
  "Before moving, check whether your king is safe.",
  "Look for checks, captures, and threats in that order.",
  "Knights love central squares. Try bringing yours closer to the action.",
  "Develop your pieces before sending your queen on an adventure.",
  "When you find a good move, look for an even better one.",
  "In the endgame, your king can become an active teammate."
];
const coach = document.createElement("aside");
coach.className = "whit-coach";
coach.setAttribute("aria-label", "Coach Whit");
coach.id = "whit-coach-panel";
coach.innerHTML = `<div class="whit-coach-avatar" aria-hidden="true"><img src="whit-knight.svg" width="54" height="54" alt=""></div><div class="whit-coach-copy"><strong>Coach Whit</strong><p id="whit-coach-tip" role="status">Ready to level up? Let's play smart chess!</p><div class="whit-coach-actions"><button type="button" id="whit-coach-hint">Coach tip</button><button type="button" id="whit-coach-toasty">Preview</button><label class="whit-reactions-setting"><input type="checkbox" id="whit-reactions-enabled" checked> Cinematic reactions</label></div></div>`;
const reactionPreferenceKey = "whitChessCinematicReactions";
let cinematicReactionsEnabled = true;
try { cinematicReactionsEnabled = localStorage.getItem(reactionPreferenceKey) !== "off"; } catch {}

const toggle = document.createElement("button");
toggle.type = "button";
toggle.className = "whit-coach-toggle";
toggle.setAttribute("aria-controls", coach.id);
function expand(open) {
  coach.hidden = !open;
  toggle.setAttribute("aria-expanded", String(open));
  toggle.textContent = open ? "× Hide coach" : "♞ Coach Whit";
}
expand(false);
toggle.onclick = () => expand(coach.hidden);
const strip = document.createElement("div");
strip.className = "whit-strip";
strip.append(toggle, coach);
document.querySelector("main").before(strip);

const overlay = document.createElement("div");
overlay.className = "whit-toasty";
overlay.setAttribute("role", "status");
overlay.innerHTML = `<span class="whit-medal" aria-hidden="true"><img src="whit-knight.svg" alt="" width="68" height="68">
  <svg viewBox="0 0 96 96"><g fill="#ffdf77">
    <path d="m13 12 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/>
    <path d="m81 3 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z"/>
    <path d="m76 68 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/>
  </g></svg></span>
  <span class="whit-caption"><small></small><strong></strong></span>`;
document.body.append(overlay);
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const setting = document.getElementById("whit-reactions-enabled");
const preview = document.getElementById("whit-coach-toasty");
const tip = document.getElementById("whit-coach-tip");
let timer, lastReactionAt = 0, tipIndex = 0;
function cancel() {
  clearTimeout(timer);
  overlay.classList.remove("whit-toasty-active", "whit-lower");
  overlay.querySelector("small").textContent = "";
  overlay.removeAttribute("data-scene");
  overlay.querySelector("strong").textContent = "";
}
function updateSetting() {
  setting.checked = cinematicReactionsEnabled;
  preview.disabled = !cinematicReactionsEnabled;
  cancel();
}
updateSetting();
setting.onchange = () => {
  cinematicReactionsEnabled = setting.checked;
  try { localStorage.setItem(reactionPreferenceKey, cinematicReactionsEnabled ? "on" : "off"); } catch {}
  updateSetting();
};
document.getElementById("whit-coach-hint").onclick = () => {
  tip.textContent = tips[tipIndex++ % tips.length];
};
const lines = {
  capture: "Piece captured!", captureStreak: "Three in a row!",
  promotion: "Pawn promoted!", puzzle: "Pattern spotted!",
  checkmate: "Checkmate! You did it!", defeat: "Let's try a new plan.",
  brilliant: "What a move!", hint: "Look for a forcing move.",
  blunder: "Pause and check your king.", toasty: "Toasty!"
};
const scenes = {
  promotion: ["crown","Promotion"], checkmate: ["crown","Checkmate"],
  puzzle: ["spark","Tactics"], captureStreak: ["spark","Capture streak"],
  defeat: ["reflect","New game"], blunder: ["reflect","Take a look"],
  toasty: ["spark","Coach Whit"]
};
function react(type) {
  if (!cinematicReactionsEnabled || !Object.hasOwn(lines, type)) return;
  if (type === "capture" && Date.now() - lastReactionAt < 8000) return;
  lastReactionAt = Date.now();
  cancel();
  if (motion.matches) {
    tip.textContent = lines[type];
    return;
  }
  const [scene, heading] = scenes[type] || ["move","Coach Whit"];
  overlay.dataset.scene = scene;
  overlay.querySelector("small").textContent = heading;
  overlay.querySelector("strong").textContent = lines[type];
  // Replaying a second achievement replaces the first, including its animation.
  void overlay.offsetWidth;
  overlay.classList.add("whit-toasty-active");
  const board = document.querySelector(".view.active .board")?.getBoundingClientRect();
  if (board && board.top < overlay.offsetHeight + 18 && board.bottom > 0) {
    if (board.bottom + overlay.offsetHeight + 18 <= innerHeight) overlay.classList.add("whit-lower");
    else if (board.right + overlay.offsetWidth + 18 > innerWidth && type !== "toasty") {
      tip.textContent = lines[type];
      cancel();
      return;
    }
  }
  timer = setTimeout(cancel, 1850);
}
preview.onclick = () => react("toasty");
document.addEventListener("whit:reaction", event => react(event.detail?.type));
document.addEventListener("whit:toasty", preview.onclick);
document.addEventListener("whit:sparta", () => react("brilliant"));
document.addEventListener("whit:cancel", cancel);
motion.addEventListener("change", cancel);
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || document.querySelector("dialog[open]")) return;
  cancel();
  if (!coach.hidden) {
    if (coach.contains(document.activeElement)) toggle.focus();
    expand(false);
  }
});
