import { readFile, writeFile, mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { url,server } from "./fixture.mjs";

const browser = await chromium.launch({channel:process.env.CHESS_BROWSER || "chrome"});
const output = process.env.AUDIT_DIR || "dist/audit";
try {
  await mkdir(output,{recursive:true});
  const page = await browser.newPage({ viewport:{width:1440,height:1000},hasTouch:true,reducedMotion:"reduce" });
  await page.route("**/*",r=>r.request().url().startsWith(url) ? r.continue() : r.abort());
  const errors = [], failures = [], scans = [];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(url,{waitUntil:"networkidle"});
  await page.addScriptTag({content:await readFile(process.env.AXE_PATH || "node_modules/axe-core/axe.min.js","utf8")});
  const version = await page.evaluate(()=>axe.version);
  const widths=[320,375,560,768,820,901,1024,1200,1440];
  const views=["play","learn","openings","challenges"];
  const scan = async name => {
    const result=await page.evaluate(async()=>{
      const report=await axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]}});
      return {incomplete:report.incomplete.map(rule=>rule.id), violations:report.violations.map(rule=>({
        id:rule.id,nodes:rule.nodes.map(n=>[n.target.join(" "),n.failureSummary])
      }))};
    });
    scans.push({name,...result});
    await page.screenshot({path:output+"/"+name+".png",fullPage:true});
  };
  for(const theme of ["light","dark"]) {
    await page.click(".nav-tab[data-view-target=play]");
    if(theme==="dark")await page.tap("#themeToggle");
    for(const width of widths) {
      await page.setViewportSize({width,height:900});
      for(const view of views) {
        await page.click(".nav-tab[data-view-target="+view+"]");
        const geometry = await page.evaluate(()=>{
          const board=document.querySelector(".view.active .board")?.getBoundingClientRect();
          return {width:document.documentElement.scrollWidth,board:board && [board.x,board.right,board.width,board.height]};
        });
        const b=geometry.board;
        if(geometry.width>width+2 || (b&&(b[0]<-1 || b[1]>width+1 || Math.abs(b[2]-b[3])>1)))
          failures.push({theme,width,view,geometry});
        if(width===320 || width===1440)await scan(theme+"-"+width+"-"+view);
        if(view==="openings" && (width===320 || width===1440)) {
          await page.click('[data-opening="1"]');
          for(const [index,count,label] of [[0,7,"pin"],[1,12,"recovery"]]) {
            await page.selectOption("#openingVariation",{index});
            await page.evaluate(n=>{
              for(let i=0;i<n;i++) document.querySelector("#openingNext").click();
            },count);
            if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))
              failures.push({theme,width,view,label});
            await scan(theme+"-"+width+"-gambit-"+label);
          }
          await page.click('[data-opening="0"]');
        }
      }
    }
  }
  await page.click(".nav-tab[data-view-target=play]");
  await page.click(".stats summary");
  await page.click(".sound-settings summary");
  await scan("controls");
  await page.click("#newGameButton");
  await page.selectOption("#difficultySelect","adaptive");
  await page.click('#playBoard [data-index="52"]');
  await scan("selected");
  await page.click('#playBoard [data-index="36"]');
  await page.waitForFunction(()=>!document.querySelector("#reviewButton").disabled);
  await page.click("#reviewButton");
  await scan("review");
  await page.keyboard.press("Escape");
  await page.click(".whit-coach-toggle");
  await scan("coach");
  await page.click(".whit-coach-toggle");
  await page.click("#profileButton");
  await scan("profile");
  await page.focus(".profile-close");
  await page.keyboard.press("Shift+Tab");
  assert.ok(await page.evaluate(()=>document.activeElement.closest("#profileModal") !== null));
  await page.keyboard.press("Tab");
  assert.ok(await page.locator(".profile-close").evaluate(el=>el===document.activeElement));
  await page.keyboard.press("Escape");
  assert.ok(await page.locator("#profileButton").evaluate(el=>el===document.activeElement));
  await page.setViewportSize({width:320,height:640});
  await page.click("#newGameButton");
  await page.tap('#playBoard [data-index="53"]');
  await page.tap('#playBoard [data-index="45"]');
  await page.click("#reviewButton");
  await page.tap("#compareLine");
  await scan("mobile-alternative");
  await page.tap("#compareLine");
  await scan("mobile-reply");
  await page.tap("#compareLine");
  await page.tap("#reviewClose");
  assert.equal(await page.locator("#reviewDialog").isVisible(),false);
  await page.click(".setup summary");
  await page.selectOption("#sideChoice","b");
  await page.selectOption("#timeMode","on");
  await scan("mobile-setup");
  await page.tap("#startGuide");
  await scan("mobile-guide");
  await page.tap('#guideBoard [data-index="52"]');
  await page.tap('#guideBoard [data-index="36"]');
  await scan("mobile-guide-success");
  await page.tap("#guideClose");
  await page.tap("#startSetup");
  await page.waitForFunction(()=>document.querySelector("#turnLabel").textContent==="Your turn");
  await scan("mobile-black-clock");
  await page.evaluate(()=>{
    const key = "whit:match:1:guest";
    const save=JSON.parse(localStorage.getItem(key));
    save.playerSide="w";
    save.flipped=false;
    save.moves=["f2f3","e7e5","g2g4"];
    save.grades=[];
    save.clock.b=100;
    save.clock.since=Date.now()-5000;
    localStorage.setItem(key,JSON.stringify(save));
  });
  await page.reload({waitUntil:"networkidle"});
  await page.addScriptTag({content:await readFile(process.env.AXE_PATH || "node_modules/axe-core/axe.min.js","utf8")});
  await page.waitForSelector("#victory");
  await scan("mobile-victory");
  await page.tap("#historyTitle");
  await scan("mobile-history");
  await page.tap("#clearHistory");
  await scan("mobile-clear");
  await page.tap("#keepHistory");
  await page.tap("#training");
  await scan("mobile-drill");
  const result = {browser:browser.version(),version,layouts:widths.length*views.length*2,failures,errors,scans};
  await writeFile(output+"/report.json",JSON.stringify(result,null,2));
  console.log(browser.version(),version,"layouts",result.layouts,"failures",JSON.stringify(failures),"exceptions",errors);
  const counts={};
  for(const {violations} of scans)for(const {id,nodes} of violations)counts[id]=(counts[id]||0)+nodes.length;
  console.log("axe findings",counts);
  assert.deepEqual(failures,[]);
  assert.deepEqual(errors,[]);
  assert.deepEqual(counts,{});
}finally{await browser.close();server.close()}
