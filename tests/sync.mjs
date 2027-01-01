// Synthetic account only. Route the game to a same-origin fixture and isolate
// its storage from the offline and guest scenarios.
export async function testSync(browser, url, assert) {
  const page = await browser.newPage({serviceWorkers:"block"});
  page.setDefaultTimeout(7000);
  const errors = [], writes = [];
  page.on("pageerror", error => errors.push(error.message));
  let available = true;
  let release;
  const delay = new Promise(resolve => { release = resolve; });
  let remote = {lastVisit:new Date().toISOString().slice(0,10),xp:100, lessons:[], puzzles:[], streak:1, soundEnabled:true, skills:{}, updatedAt:"initial"};
  const player = {id:"fixture-player", username:"TestKnight"};
  await page.route("**/*", async route => {
    const target = route.request().url();
    if (!target.startsWith(url)) return route.abort();
    if (target === url + "config.js") return route.fulfill({contentType:"text/javascript", body:"window.WHIT_CHESS_CONFIG={apiBase:location.origin};"});
    if (target === url + "api/me") return available ? route.fulfill({json:{player,progress:remote}}) : route.abort();
    if (target === url + "api/progress") {
      const save = route.request().postDataJSON();
      writes.push(save);
      if (writes.length === 1) await delay;
      if (save.baseUpdatedAt !== remote.updatedAt)
        return route.fulfill({status:409,json:{progress:remote}});
      remote = {...save,updatedAt:"server-" + writes.length};
      return route.fulfill({json:{progress:remote}});
    }
    if (target === url + "auth/logout") return route.fulfill({status:204});
    return route.continue();
  });
  const storage = () => page.evaluate(() => JSON.parse(localStorage.getItem("whutTheChessProgress")));
  const synced = () => page.waitForFunction(() => {
    const data = JSON.parse(localStorage.getItem("whutTheChessProgress"));
    return data?.account?.owner && !data.account.dirty;
  },null,{timeout:7000});
  try {
    await page.goto(url,{waitUntil:"networkidle"});
    await synced();
    const request = page.waitForRequest(url + "api/progress");
    await page.locator("#soundToggle").click();
    await request;
    await page.locator("#soundToggle").click();
    release();
    await synced();
    assert.deepEqual(writes.map(save => save.soundEnabled),[false,true]);
    assert.deepEqual(writes.map(save=>save.baseUpdatedAt),["initial","server-1"]);
    assert.ok(writes.every(save => !("account" in save) && !("player" in save)));
    available = false;
    await page.reload({waitUntil:"networkidle"});
    await page.locator("#soundToggle").click();
    assert.equal((await storage()).account.dirty,true);
    available = true;
    await page.reload({waitUntil:"networkidle"});
    await synced();
    assert.equal(remote.soundEnabled,false);
    available = false;
    await page.reload({waitUntil:"networkidle"});
    await page.locator("#soundToggle").click();
    remote = {...remote, xp:210,updatedAt:"another-device"};
    available = true;
    await page.reload({waitUntil:"networkidle"});
    await page.locator("#profileButton").click();
    await page.locator("#saveConflict").waitFor({state:"visible"});
    assert.equal(writes.length,3);
    await page.locator("#keepCloud").click();
    assert.equal((await storage()).xp,210);
    assert.equal((await storage()).account.dirty,false);
    await page.click(".profile-close");
    remote = {...remote,xp:300,updatedAt:"simultaneous-edit"};
    await page.click("#soundToggle");
    await page.click("#profileButton");
    await page.locator("#saveConflict").waitFor({state:"visible"});
    assert.equal((await storage()).account.dirty,true);
    assert.equal(remote.xp,300);
    await page.click("#keepLocal");
    await synced();
    assert.equal(writes.at(-1).baseUpdatedAt,"simultaneous-edit");
    assert.equal(remote.xp,210);
    await page.locator("#signoutButton").click();
    await page.locator("#loginForm").waitFor({state:"visible"});
    assert.equal((await storage()).account.owner,null);
    assert.equal((await storage()).xp,0);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("whutTheChessProgress:fixture-player")).xp),210);
    assert.deepEqual(errors,[]);
    console.log("Delayed sync, offline recovery and conflicting cloud save passed");
  } finally {
    release();
    await page.close();
  }
}
