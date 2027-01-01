import { testSync } from "./sync.mjs";
import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright";
import { url, server } from "./fixture.mjs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

async function directLaunch(browser, path = resolve(process.env.CHESS_ROOT || ".", "index.html")) {
  const page = await browser.newPage({viewport:{width:1700,height:1345}});
  const errors = [], network = [];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("console",m=>{if (m.type()==="error") errors.push(m.text());});
  await page.route(/^https?:/,r=>{network.push(r.request().url());return r.abort();});
  await page.goto(pathToFileURL(resolve(path)).href);
  assert.deepEqual(errors,[]);
  assert.equal(await page.locator("#playBoard .square").count(),64);
  assert.equal(await page.locator("#playBoard .piece").count(),32);
  assert.ok(await page.isDisabled("#profileButton"));
  assert.ok(await page.isVisible(".whit-coach-toggle"));
  await page.setViewportSize({width:1688,height:1270});
  await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations===1).map(a=>a.finished.catch(()=>{}))));
  const frame = await page.locator(".board-shell").boundingBox();
  const board = await page.locator("#playBoard").boundingBox();
  assert.ok(Math.abs(board.x-frame.x-(frame.width-board.width)/2)<1,"centered board");
  const actions = await page.locator(".game-actions").boundingBox();
  assert.ok(actions.y+actions.height<=1270,"controls visible at desktop screenshot size");
  if (process.env.CHESS_SHOTS) await page.screenshot({path:"../direct-launch.png"});
  await page.selectOption("#difficultySelect","jedi");
  await page.click('#playBoard [data-index="52"]');
  await page.click('#playBoard [data-index="36"]');
  await page.waitForFunction(()=>document.querySelectorAll("#moveLog .move-number").length===2,null,{timeout:8000});
  await page.reload();
  assert.equal(await page.locator("#moveLog .move-number").count(),2);
  await page.click("#undoButton");
  assert.equal(await page.locator("#moveLog .move-number").count(),0);
  await page.click('.nav-tab[data-view-target="openings"]');
  await page.click('[data-opening="1"]');
  const advance = steps => page.evaluate(n=>{
    for(let i=0;i<n;i++) document.querySelector("#openingNext").click();
  },steps);
  await advance(7);
  assert.equal(await page.innerText("#openingMoveTitle"),"4. Bg5");
  assert.match(await page.innerText("#openingRoute"),/bishop · c1 to g5/);
  await page.click("#openingNext");
  assert.equal(await page.innerText("#openingMoveTitle"),"4... Be7");
  await page.click("#openingPrev");
  assert.equal(await page.innerText("#openingMoveTitle"),"4. Bg5");
  await advance(5);
  assert.equal(await page.innerText("#lineMoves"),"1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 Nbd7");
  await page.selectOption("#openingVariation",{index:1});
  assert.ok(await page.isDisabled("#openingPrev"));
  await advance(9);
  assert.equal(await page.innerText("#openingMoveTitle"),"5. Bxc4");
  assert.match(await page.innerText("#openingRoute"),/bishop · f1 captures on c4/);
  await page.click("#openingReset");
  assert.equal(await page.locator("#openingVariation").evaluate(el=>el.selectedIndex),1);
  assert.ok(await page.isHidden("#lineMoves"));
  assert.deepEqual(network,[]);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log("Direct file launch, expert reply, reload and undo passed without network requests.");
}
try {
const channel = process.env.CHESS_BROWSER;
for (const engine of channel ? [chromium] : [chromium, firefox, webkit]) {
let browser;
try {
  browser = await engine.launch({headless:true,channel});
  if (engine === chromium) await directLaunch(browser);
  if (engine === chromium && process.env.CHESS_STANDALONE) await directLaunch(browser,process.env.CHESS_STANDALONE);
  const page = await browser.newPage({viewport:{width:375,height:812}});
  await page.route("**/*", route => route.request().url().startsWith(url) ? route.continue() : route.abort());
  page.setDefaultTimeout(8000);
  console.log("Browser smoke: loading game");
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  // Scope the daily puzzle clock to this page. A browser-wide clock can
  // stall in Edge after a download opens a browser-managed document.
  await page.addInitScript(() => {
    const now = Date.now;
    Date.now = () => sessionStorage.testDay ? Number(sessionStorage.testDay) * 86400000 : now();
  });
  await page.goto(url,{waitUntil:"networkidle"});
  assert.equal(await page.locator('script[src="local-game.js"]').count(),0);
  assert.equal(await page.locator("#playBoard .square").count(),64);
  console.log("Browser smoke: board loaded");
  const guideSquare = n => page.locator('#guideBoard [data-index="'+n+'"]');
  const beforeGuide = await page.evaluate(()=>JSON.stringify(localStorage));
  await page.click("#startGuide");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  assert.match(await page.innerText("#guideText"),/legal/);
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await page.click("#guideNext");
  for (const [from,to] of [[62,45],[60,62],[14,22],[36,26]]) {
    await page.click("#guideHint");
    await guideSquare(from).click();
    await guideSquare(to).click();
    await page.click("#guideNext");
  }
  assert.ok(await page.isHidden("#guide"));
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),beforeGuide);
  console.log("Five guided moves and save isolation passed.");
  assert.equal(await page.locator("#playBoard .sculpted svg").count(),32);
  assert.ok(await page.locator("#playBoard svg use").evaluateAll(nodes =>
    nodes.every(n => n.getBBox().width > 20 && n.getBBox().height > 30)), "all vector silhouettes rendered");
  if (process.env.CHESS_SHOTS) {
    await page.setViewportSize({width:1440,height:1050});
    await page.locator("#playBoard").screenshot({path:"../originals.png"});
    await page.setViewportSize({width:375,height:812});
  }
  for (const style of ["classic","candy","neon","wood","letters","whit"]) {
    await page.selectOption("#pieceThemeSelect",style);
    assert.equal(await page.locator("#playBoard .piece").count(),32);
    assert.equal(await page.locator("#playBoard svg").count(),style === "whit" ? 32 : 0);
  }
  assert.match(await page.locator('#playBoard [data-index="40"]').getAttribute("aria-label"),/empty/);
  assert.equal(await page.locator("#whit-coach-panel").isHidden(),true);
  await page.locator(".whit-coach-toggle").click();
  assert.equal(await page.locator("#whit-coach-panel").isVisible(),true);
  await page.locator("#whit-reactions-enabled").uncheck();
  assert.equal(await page.evaluate(()=>localStorage.getItem("whitChessCinematicReactions")),"off");
  await page.locator(".whit-coach-toggle").click();
  await page.locator('#playBoard [data-index="52"]').click();
  await page.locator('#playBoard [data-index="36"]').click();
  assert.equal(await page.locator("#moveCredit").textContent(),"+1 XP");
  assert.equal(await page.locator("#toast.show").count(),0,"legal move feedback stays outside the board");
  await page.waitForTimeout(750);
  assert.ok((await page.locator("#moveLog").innerText()).includes("e2"));
  await page.locator("#newGameButton").click();
  assert.equal((await page.locator("#moveLog").innerText()).includes("e2"),false);
  await page.locator('#playBoard [data-index="60"]').focus();
  await page.keyboard.press("ArrowLeft");
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.index),"59");
  await page.reload({waitUntil:"networkidle"});
  await page.locator(".whit-coach-toggle").click();
  assert.equal(await page.locator("#whit-reactions-enabled").isChecked(),false);
  console.log("Browser smoke: responsive layouts");
  // Test the entire responsive range and keyboard board semantics.
  for (const width of [320,375,768,1024,1440]) {
    await page.setViewportSize({width,height:900});
    await page.waitForTimeout(50);
    assert.equal(await page.locator("#playBoard .square").count(),64,"64 squares at "+width);
    assert.equal(await page.locator("#playBoard [tabindex='0']").count(),1,"one board tab stop at "+width);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 2);
    if (overflow) console.log(await page.evaluate(() => [...document.querySelectorAll("body *")]
      .filter(el => el.getBoundingClientRect().right > innerWidth + 2)
      .map(el => [el.className, Math.round(el.getBoundingClientRect().right)]).slice(0,15)));
    assert.equal(overflow,false,"no horizontal page overflow at "+width);
  }
  // A restarted match must not be mutated by the previous match's pending AI timer.
  await page.setViewportSize({width:375,height:812});
  await page.locator('#playBoard [data-index="52"]').click();
  await page.locator('#playBoard [data-index="36"]').click();
  await page.locator("#newGameButton").click();
  await page.waitForTimeout(700);
  assert.equal((await page.locator("#moveLog").innerText()).includes("e2"),false,"old AI callback ignored");
  await page.locator("#playBoard").evaluate(element => element.scrollIntoView({block:"center"}));
  const selected = page.locator('#playBoard [data-index="52"]');
  await selected.click();
  assert.match(await page.locator('#playBoard [data-index="52"]').getAttribute("aria-label"), /selected/);
  assert.match(await page.locator('#playBoard [data-index="36"]').getAttribute("aria-label"), /legal destination/);
  assert.equal(await page.locator("#playBoard [role=row]").count(),8);
  await page.locator(".sound-settings summary").click();
  assert.equal(await page.locator("#spokenCheers").isChecked(),false);
  await page.locator("#effectsVolume").focus();
  await page.keyboard.press("Home");
  assert.ok(await page.locator("#previewSound").isDisabled());
  await page.keyboard.press("ArrowRight");
  await page.locator("#previewSound").click();
  await page.locator("#soundToggle").click();
  assert.ok(await page.locator("#previewSound").isDisabled());
  assert.equal(await page.locator("#soundToggle").getAttribute("aria-pressed"),"false");
  await page.reload({waitUntil:"networkidle"});
  assert.equal(await page.locator("#effectsVolume").inputValue(),"5");
  assert.equal(await page.locator("#soundToggle").getAttribute("aria-pressed"),"false");
  await page.locator(".whit-coach-toggle").click();
  const preview = page.locator("#whit-coach-toasty");
  assert.ok(await preview.isDisabled());
  await page.locator("#whit-reactions-enabled").check();
  await preview.click();
  assert.equal(await page.locator(".whit-toasty-active").count(),1);
  assert.equal(await page.locator(".whit-toasty").getAttribute("data-scene"),"spark");
  if (process.env.CHESS_SHOTS) {
    await page.waitForTimeout(550);
    await page.screenshot({path:"../reactions.png"});
  }
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".whit-toasty-active").count(),0);
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.locator(".whit-coach-toggle").click();
  await preview.click();
  assert.equal(await page.locator(".whit-toasty-active").count(),0);
  await page.keyboard.press("Escape");
  const xp = () => page.evaluate(() => JSON.parse(localStorage.getItem("whutTheChessProgress")).xp);
  const startXP = await xp();
  for (const view of ["play","learn","openings","challenges"]) {
    await page.locator(".nav-tab[data-view-target="+view+"]").click();
    await page.setViewportSize({width:320,height:800});
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), view+" fits 320px");
    if (process.env.CHESS_SHOTS) await page.screenshot({path:"../"+view+".png",fullPage:true});
    if (view === "learn") {
      const complete = page.locator("#completeLesson");
      assert.ok(await complete.isDisabled());
      await page.locator("#lessonChoices button").first().click();
      assert.ok(await complete.isDisabled());
      await page.locator("#lessonChoices button").nth(1).click();
      await complete.click();
      assert.equal(await xp(),startXP+20);
      await page.locator("#lessonChoices button").nth(1).click();
      assert.ok(await complete.isDisabled());
    }
  }
  const square = i => page.locator('#challengeBoard [data-index="'+i+'"]');
  await square(61).focus();
  await page.keyboard.press("Enter");
  for (let i=0;i<7;i++) await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  assert.equal(await xp(), startXP+50);
  await page.locator('[data-puzzle="0"]').click();
  await square(61).click();
  await square(5).click();
  assert.equal(await xp(), startXP+50, "review does not award duplicate XP");
  await page.locator('.nav-tab[data-view-target="play"]').click();
  await page.locator("#difficultySelect").selectOption("pet");
  await page.evaluate(() => { Math.random = () => 0; });
  const play = async (from,to) => {
    await page.locator('#playBoard [data-index="'+from+'"]').click();
    await page.locator('#playBoard [data-index="'+to+'"]').click();
    await page.waitForFunction(() => document.querySelector("#turnLabel").textContent === "Your turn", null, {timeout:5000});
  };
  await play(52,36);
  await play(62,45);
  await play(61,34);
  await play(60,62);
  assert.equal(await page.locator("#missionProgress").innerText(),"3 / 3");
  const earned = await xp();
  const livePosition = () => page.locator("#playBoard .square").evaluateAll(squares =>
    squares.map(el => el.getAttribute("aria-label")));
  const beforeReview = await livePosition();
  await page.locator("#reviewButton").click();
  assert.match(await page.locator("#reviewStatus").innerText(), /8 of 8/);
  await page.keyboard.press("ArrowLeft");
  assert.match(await page.locator("#reviewStatus").innerText(), /castling/);
  await page.keyboard.press("Home");
  assert.match(await page.locator("#reviewStatus").innerText(), /Starting position/);
  await page.locator("#reviewNext").click();
  assert.match(await page.locator("#reviewStatus").innerText(), /e2 to e4/);
  const compare = page.locator("#compareLine");
  for (let i=0; i<6 && !await compare.isVisible(); i++) await page.click("#reviewNext");
  const position = () => page.locator("#reviewBoard .square").evaluateAll(nodes=>nodes.map(n=>n.getAttribute("aria-label")));
  const actual = await position();
  await compare.click();
  assert.notDeepEqual(await position(),actual);
  await compare.click();
  assert.match(await page.innerText("#reviewStatus"),/Possible reply/);
  if (engine === chromium) {
    const pending = page.waitForEvent("download");
    await page.click("#savePGN");
    const file = await pending;
    assert.equal(file.suggestedFilename(),"Whit-the-Chess.pgn");
    const {readFile} = await import("node:fs/promises");
    const pgn = await readFile(await file.path(),"utf8");
    assert.match(pgn,/1\. e4 .*4\. O-O .* \*/);
    assert.ok(!pgn.includes("@"));
  }
  await compare.click();
  assert.deepEqual(await position(),actual);
  await page.keyboard.press("Escape");
  assert.deepEqual(await livePosition(),beforeReview);
  assert.equal(await xp(),earned);
  assert.equal(earned,startXP+84);
  await page.locator("#undoButton").click();
  assert.equal(await page.locator("#missionProgress").innerText(),"2 / 3");
  await play(60,62);
  assert.equal(await xp(),earned,"undo and replay cannot duplicate mission or move XP");
  await page.locator("#newGameButton").click();
  await page.evaluate(() => {
    document.querySelector('#playBoard [data-index="52"]').click();
    document.querySelector('#playBoard [data-index="36"]').click();
    document.querySelector("#undoButton").click();
  });
  await page.waitForTimeout(650);
  assert.equal(await page.locator("#moveLog .move-number").count(),0);
  assert.ok(await page.locator("#reviewButton").isDisabled());
  assert.match(await page.locator('#playBoard [data-index="52"]').getAttribute("aria-label"), /white pawn/);
  await play(55,39);
  await play(39,31);
  await play(31,23);
  await play(23,14);
  const pawn = page.locator('#playBoard [data-index="14"]');
  const corner = page.locator('#playBoard [data-index="7"]');
  await pawn.click();
  await corner.focus();
  await page.keyboard.press("Enter");
  assert.ok(await page.locator("#promotion").isVisible());
  const beforePromotion = await xp();
  await page.keyboard.press("Escape");
  assert.equal(await xp(),beforePromotion);
  assert.match(await pawn.getAttribute("aria-label"),/white pawn/);
  await corner.click();
  await page.getByRole("button",{name:"Knight",exact:true}).click();
  await page.waitForFunction(() => !document.querySelector("#reviewButton").disabled, null, {timeout:5000});
  assert.match(await corner.getAttribute("aria-label"),/white knight/);
  assert.match(await page.locator("#moveLog").innerText(),/= knight/);
  await page.locator("#undoButton").click();
  assert.match(await pawn.getAttribute("aria-label"),/white pawn/);
  assert.match(await corner.getAttribute("aria-label"),/black rook/);
  await page.locator('.nav-tab[data-view-target="openings"]').click();
  const strategies = await page.evaluate(() => {
    const board = () => [...document.querySelectorAll("#openingBoard .square")]
      .map(square => square.querySelector(".piece")?.textContent || ".").join("|");
    const next = document.querySelector("#openingNext");
    let lines = 0, moves = 0;
    for (const tab of document.querySelectorAll("[data-strategy]")) {
      tab.click();
      const indices = [...document.querySelectorAll("[data-opening]")].map(el => el.dataset.opening);
      for (const index of indices) {
        document.querySelector('[data-opening="' + index + '"]').click();
        const picker=document.querySelector("#openingVariation");
        const variants=tab.dataset.strategy==="opening" ? 2 : 0;
        if(picker.options.length!==variants || document.querySelector("#linePicker").hidden !== (variants===0))
          throw new Error("Wrong variation picker for "+index);
        const initial=board();
        let awarded;
        for(let v=0; v<Math.max(1,variants); v++) {
          if(v) { picker.selectedIndex=v; picker.dispatchEvent(new Event("change")); }
          if(board()!==initial) throw new Error("Variation did not reset the board");
          lines++;
          let step = 0;
          while (!next.disabled) {
            const before = board();
            next.click();
            if (++step > 80 || board() === before || !document.querySelector("#openingExplanation").textContent)
              throw new Error(document.querySelector("#openingName").textContent + " stalled at " + step);
            moves++;
          }
          const xp=JSON.parse(localStorage.getItem("whutTheChessProgress")).xp;
          if(v && xp!==awarded) throw new Error("Duplicate credit for "+index);
          awarded=xp;
          const final=board();
          document.querySelector("#openingPrev").click();
          if(next.disabled || board()===final) throw new Error("Cannot step back");
          next.click();
          if(board()!==final || JSON.parse(localStorage.getItem("whutTheChessProgress")).xp!==xp)
            throw new Error("Replay changed position or XP");
        }
      }
    }
    return {lines,moves};
  });
  assert.deepEqual(strategies,{lines:62,moves:498});
  console.log("Strategy Lab",strategies);
  // Keep this test independent of the runner's time zone and the live calendar.
  await page.evaluate(() => { sessionStorage.testDay = "21000"; });
  const challenges = page.locator('.nav-tab[data-view-target="challenges"]');
  await challenges.click();
  await page.locator('[data-puzzle="0"]').click();
  await square(61).click();
  await square(53).click();
  assert.match(await page.locator("#reviewCount").innerText(),/1 puzzle to review/);
  await page.reload({waitUntil:"networkidle"});
  await challenges.click();
  await page.locator("#practiceStart").click();
  await square(61).click();
  await square(5).click();
  assert.match(await page.locator("#reviewCount").innerText(),/tactics solved/);
  await page.selectOption("#puzzleTheme","Knight forks");
  assert.match(await page.locator("#challengePrompt").innerText(),/fork the queen/);
  await page.locator("#setForward").click();
  assert.match(await page.locator(".puzzle-choice.active").innerText(),/Knight forks · 7/);
  await page.selectOption("#puzzleTheme","all");
  const beforeDaily = await xp();
  for (let attempt = 0; attempt < 2; attempt++) {
    await page.locator("#dailyStart").click();
    await square(58).click();
    await square(2).click();
    assert.match(await page.locator("#challengeFeedback").innerText(),/Checkmate/);
    await page.locator("#nextChallenge").click();
    assert.ok(await page.locator("#puzzleHint").isVisible());
    assert.equal(await xp(),beforeDaily+15);
    await page.reload({waitUntil:"networkidle"});
    await challenges.click();
    assert.equal(await page.locator("#dailyStart").innerText(),"Replay");
  }
  await page.locator("#badgeCount").click();
  assert.ok(await page.locator("#badgeList .earned").count() >= 2);
  if (process.env.CHESS_SHOTS) await page.screenshot({path:"../practice.png",fullPage:true});
  await page.evaluate(() => { sessionStorage.testDay = "21001"; });
  await challenges.click();
  assert.match(await page.locator("#reviewCount").innerText(),/1 puzzle to review/);
  assert.match(await page.locator("#dailyStart").innerText(),/15 XP/);
  if (engine === chromium) {
    await page.waitForFunction(() => navigator.serviceWorker?.controller, null, {timeout:8000});
    const cached = await page.evaluate(async () => {
      const keys = (await caches.keys()).filter(name => name.startsWith("whit-chess:"));
      const requests = await (await caches.open(keys[0])).keys();
      return requests.map(r => r.url).sort();
    });
    assert.deepEqual(cached, ["index.html","styles.css","config.js","app.js","engine.js","search-worker.js","match.js","positions.js","effects.js","practice.js",
      "strategy-data.js","coach-whit.js","whit-knight.svg","manifest.webmanifest","knight-192.png","knight-512.png"]
      .map(file => url + file).sort());
    await page.context().setOffline(true);
    await page.reload({waitUntil:"domcontentloaded"});
    await page.locator("#offlineNotice").waitFor({state:"visible"});
    assert.equal(await page.locator("#moveLog .move-number").count(),8,"restored match after offline reload");
    await page.locator("#newGameButton").click();
    await page.locator('#playBoard [data-index="52"]').click();
    await page.locator('#playBoard [data-index="36"]').click();
    await page.reload({waitUntil:"domcontentloaded"});
    await page.waitForFunction(() => document.querySelectorAll("#moveLog .move-number").length === 2);
    await page.waitForTimeout(550);
    assert.equal(await page.locator("#moveLog .move-number").count(),2,"one restored reply");
    await page.locator("#undoButton").click();
    assert.ok(await page.locator("#undoButton").isDisabled());
    await page.selectOption("#difficultySelect","jedi");
    await page.evaluate(() => {
      const NativeWorker = window.Worker;
      window.Worker = class extends NativeWorker {
        constructor(...args) {
          super(...args);
          this.addEventListener("message", () => window.workerReplied = true);
        }
      };
    });
    await play(52,36);
    assert.ok(await page.evaluate(() => window.workerReplied), "offline expert reply came from worker");
    await page.locator("#undoButton").click();
    await page.evaluate(() => {
      window.Worker = class {
        postMessage() { window.searchStarted = true; }
        terminate() { window.searchStopped = true; }
      };
    });
    await page.locator('#playBoard [data-index="52"]').click();
    await page.locator('#playBoard [data-index="36"]').click();
    await page.waitForFunction(() => window.searchStarted);
    await page.locator("#undoButton").click();
    assert.ok(await page.evaluate(() => window.searchStopped));
    await page.evaluate(() => { window.Worker = undefined; });
    await page.selectOption("#difficultySelect","force");
    await play(52,36);
    await page.locator("#undoButton").click();
    await page.context().setOffline(false);
    console.log("Offline expert worker, cancellation and fallback passed");
    console.log("Offline reload, cache allowlist and coach reply passed");
    await testSync(browser,url,assert);
  }
  if (engine === chromium) {
    // Start adaptive mode at its gentlest tier and exercise actual wins.
    await page.evaluate(() => {
      const data = JSON.parse(localStorage.getItem("whutTheChessProgress"));
      data.skills.matches = {win:0,loss:0,draw:0,moves:0,accurate:0,tier:0,recent:[]};
      localStorage.setItem("whutTheChessProgress", JSON.stringify(data));
    });
    await page.reload({waitUntil:"networkidle"});
    await page.evaluate(() => { Math.random = () => 0; });
    await page.locator("#difficultySelect").selectOption("adaptive");
    const stats = () => page.evaluate(() => JSON.parse(localStorage.getItem("whutTheChessProgress")).skills.matches);
    for (let turn = 0; turn < 2; turn++) {
      await page.locator("#newGameButton").click();
      await play(52,36);
      await play(61,34);
      await play(59,31);
      await page.locator('#playBoard [data-index="31"]').click();
      await page.locator('#playBoard [data-index="13"]').click();
      assert.match(await page.locator("#matchResult").innerText(),/You won/);
      assert.equal((await stats()).win,turn+1);
      if (!turn) assert.match(await page.innerText("#victoryDetail"),/First victory/);
      if (!turn) {
        await page.locator("#keyReview").click();
        assert.ok(await page.locator("#insightReason").isVisible());
        if (process.env.CHESS_SHOTS) await page.screenshot({path:"../study.png"});
        await page.keyboard.press("Escape");
        await page.locator("#undoButton").click();
        await page.locator('#playBoard [data-index="31"]').click();
        await page.locator('#playBoard [data-index="13"]').click();
        assert.equal((await stats()).win,1);
      }
    }
    assert.equal((await stats()).tier,1);
    await page.reload({waitUntil:"networkidle"});
    assert.match(await page.locator("#matchResult").innerText(),/You won/);
    await page.locator(".stats summary").click();
    assert.equal(await page.locator("#trend li").count(),2);
    if (process.env.CHESS_SHOTS) await page.screenshot({path:"../stats.png",fullPage:true});
    await page.locator("#newGameButton").click();
    assert.match(await page.locator("#adaptiveNote").innerText(),/Pawnawan/);
    console.log("Completed matches, replay guard, review, stats and adaptive tier passed");
  }
  // Firefox and WebKit finish the daily puzzle section on Challenges.
  await page.click('.nav-tab[data-view-target="play"]');
  await page.click(".setup summary");
  await page.selectOption("#sideChoice","b");
  await page.selectOption("#difficultySelect","pet");
  await page.click("#startSetup");
  await page.waitForFunction(()=>document.querySelector("#turnLabel").textContent === "Your turn");
  assert.equal(await page.locator("#playBoard .square").first().getAttribute("data-index"),"63");
  assert.ok(await page.isDisabled("#undoButton"));
  await page.focus('#playBoard [data-index="12"]');
  await page.keyboard.press("ArrowUp");
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.index),"20");
  await page.click("#flipBoard");
  assert.equal(await page.locator("#playBoard .square").first().getAttribute("data-index"),"0");
  await page.click("#flipBoard");
  await page.click('#playBoard [data-index="12"]');
  await page.click('#playBoard [data-index="28"]');
  await page.waitForFunction(()=>document.querySelectorAll("#moveLog .move-number").length === 3);
  await page.reload({waitUntil:"networkidle"});
  assert.match(await page.innerText("#missionProgress"),/1 \/ 3/);
  await page.click("#reviewButton");
  assert.match(await page.innerText("#insightTitle"),/e7 → e5/);
  await page.click("#reviewClose");
  await page.click("#undoButton");
  assert.equal(await page.locator("#moveLog .move-number").count(),1);
  assert.equal(await page.innerText("#turnLabel"),"Your turn");
  console.log("Black opening, rotation, keyboard, restore, analysis and undo passed.");
  await page.evaluate(()=>{
    sessionStorage.removeItem("testDay");
    const key = "whit:match:1:guest";
    const save=JSON.parse(localStorage.getItem(key));
    save.moves=["f2f3","e7e5","g2g4"];
    save.grades=[];
    save.visible=3;
    localStorage.setItem(key,JSON.stringify(save));
  });
  await page.reload({waitUntil:"networkidle"});
  await page.click('#playBoard [data-index="3"]');
  await page.click('#playBoard [data-index="39"]');
  assert.match(await page.innerText("#victoryTitle"),/Black wins/);
  if (engine === chromium) assert.match(await page.innerText("#victoryDetail"),/Both sides/);
  await page.click("#keyReview");
  assert.match(await page.innerText("#insightReason"),/Checkmate/);
  await page.click("#reviewClose");
  console.log("Black checkmate, personalized analysis and victory badges passed.");
  await page.click(".setup summary");
  await page.selectOption("#sideChoice","w");
  await page.selectOption("#timeMode","on");
  await page.fill("#minutes","1");
  await page.fill("#bonus","10");
  await page.click("#startSetup");
  await page.click('#playBoard [data-index="52"]');
  await page.click('#playBoard [data-index="36"]');
  await page.waitForFunction(()=>document.querySelector("#turnLabel").textContent === "Your turn");
  assert.ok(await page.isDisabled("#undoButton"));
  assert.match(await page.innerText("#clock-w"),/1:0[5-9]|1:10/);
  await page.evaluate(() => {
    const slot="whit:match:1:guest";
    const save=JSON.parse(localStorage.getItem(slot));
    save.clock.since -= 80000;
    localStorage.setItem(slot,JSON.stringify(save));
  });
  await page.reload({waitUntil:"networkidle"});
  assert.match(await page.innerText("#turnLabel"),/time/);
  await page.reload({waitUntil:"networkidle"});
  assert.match(await page.innerText("#turnLabel"),/time/);
  assert.ok(await page.isEnabled("#reviewButton"));
  assert.equal(await page.inputValue("#timeMode"),"on");
  assert.equal(await page.inputValue("#minutes"),"1");
  assert.equal(await page.inputValue("#bonus"),"10");
  console.log("Timed increment, expiration, persistence and review passed.");
  assert.equal(await page.locator("#historyList li").count(),engine === chromium ? 4 : 2);
  await page.click("#historyTitle");
  await page.locator("#historyList li button").first().click();
  assert.match(await page.innerText("#reviewStatus"),/2 of 2/);
  await page.click("#reviewClose");
  await page.evaluate(()=>{
    const key = "whit:match:1:guest";
    const record = JSON.parse(localStorage.getItem(key));
    record.moves = ["f2f3","e7e5","g2g4","d7d5"];
    record.grades = [];
    record.recorded = false;
    record.clock.w = 100;
    record.clock.since = Date.now()-1000;
    localStorage.setItem(key,JSON.stringify(record));
  });
  await page.reload({waitUntil:"networkidle"});
  await page.click("#historyTitle");
  assert.match(await page.innerText("#training"),/King safety/);
  const initial = await xp();
  await page.click("#training");
  await page.locator("#drillOptions button").filter({hasText:"g2 → g4"}).click();
  assert.match(await page.innerText("#drillFeedback"),/Try again/);
  await page.locator("#drillOptions button").filter({hasNotText:"g2 → g4"}).click();
  assert.match(await page.innerText("#drillFeedback"),/Coach’s pick/);
  await page.click("#drillReview");
  assert.match(await page.innerText("#reviewStatus"),/3 of 4/);
  await page.click("#reviewClose");
  assert.equal(await xp(),initial);
  assert.equal(await page.locator("#moveLog .move-number").count(),2);
  assert.match(await page.innerText("#turnLabel"),/time/);
  console.log("History, personalized drills and isolated replay passed.");
  const games = await page.locator("#historyList li").count();
  if (engine === chromium) {
    const pending = page.waitForEvent("download");
    await page.click("#exportHistory");
    const archive = await pending;
    const {readFile} = await import("node:fs/promises");
    const pgn = await readFile(await archive.path(),"utf8");
    assert.equal(archive.suggestedFilename(),"Whit-the-Chess-history.pgn");
    assert.equal(pgn.match(/\[Event /g).length,games);
    assert.match(pgn,/\[TimeControl "60\+10"\]/);
    assert.match(pgn,/\[Black "Player"\]/);
    assert.ok(!pgn.includes("@"));
  }
  await page.click("#clearHistory");
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#historyList li").count(),games);
  await page.evaluate(()=>localStorage.setItem("whit:match:1:player:another:library","untouched"));
  await page.click("#clearHistory");
  await page.click("#confirmClear");
  assert.equal(await page.evaluate(()=>localStorage.getItem("whit:match:1:player:another:library")),"untouched");
  await page.reload({waitUntil:"networkidle"});
  assert.equal(await page.locator("#historyList li").count(),0);
  assert.equal(await xp(),initial);
  assert.match(await page.innerText("#turnLabel"),/time/);
  await page.click("#newGameButton");
  assert.match(await page.innerText("#clock-w"),/1:00|0:59/);
  console.log("Archive export, scoped clearing and timed rematch passed.");

  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {get() { throw new DOMException("Blocked","SecurityError"); }});
  });
  await page.reload({waitUntil:"networkidle"});
  await page.locator("#themeToggle").click();
  assert.equal(await page.locator("#playBoard .square").count(),64,"storage denied");
  assert.deepEqual(errors,[],"no browser runtime exceptions");
  console.log((channel || engine.name())+" mobile smoke test passed.");
} finally {await browser?.close(); }
}
} finally { server.close(); }
