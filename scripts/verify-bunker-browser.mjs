import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const repoDir = process.cwd();
const distDir = path.join(repoDir, "dist");
const outDir = "C:/Users/Administrator/.gemini/antigravity/brain/f9b33302-cbd4-4180-8ade-332541ff7955";
fs.mkdirSync(outDir, { recursive: true });

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  const req = createRequire(import.meta.url);
  for (const dir of [process.env.NODE_PATH, "D:/Nodejs/node_global/node_modules", "C:/Users/Administrator/AppData/Roaming/npm/node_modules"].filter(Boolean)) {
    const p = path.join(dir, "playwright");
    if (fs.existsSync(p)) {
      ({ chromium } = req(p));
      break;
    }
  }
  if (!chromium) throw new Error("playwright module not found");
}

const { createApp } = await import(pathToFileURL(path.join(repoDir, "server/index.mjs")).href);

const now = Math.floor(Date.now() / 1000);
const mockRows = Array.from({ length: 10 }, (_, idx) => ({
  userId: 101 + idx,
  username: `bunker_user_${idx + 1}@example.com`,
  modelName: idx % 2 === 0 ? "claude-4" : "gpt-5",
  createdAt: now - 120 * (idx + 1),
  tokenUsed: (10 - idx) * 850000,
  count: (10 - idx) * 320,
}));

const apiHandler = createApp(
  {
    source: "sub2api",
    host: "127.0.0.1",
    port: 0,
    sub2ApiBaseUrl: "https://sub2api.example.com",
    sub2ApiAdminApiKey: "qa-key",
    timeoutMs: 1000,
    cacheMs: 60000,
    timezoneOffsetMinutes: 480,
    corsOrigins: ["*"],
  },
  async () => mockRows,
  async () => ({ id: 106, name: "bunker_user_6@example.com" }),
);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".json": "application/json",
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url || "/", "http://127.0.0.1");
  if (url.pathname.startsWith("/api/") || url.pathname === "/healthz") {
    void apiHandler(req, res);
    return;
  }
  let rel = url.pathname;
  if (rel.startsWith("/game/")) rel = rel.slice("/game/".length);
  else rel = rel.replace(/^\/+/, "");
  if (!rel) rel = "index.html";
  const filePath = path.join(distDir, rel);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
    return;
  }
  res.writeHead(404);
  res.end("Not Found");
});

await new Promise((r) => server.listen(0, "127.0.0.1", r));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}/game/?test=1`;

let browser;
for (const fn of [
  () => chromium.launch({ headless: true }),
  () => chromium.launch({ headless: true, channel: "chrome" }),
  () => chromium.launch({ headless: true, channel: "msedge" }),
]) {
  try {
    browser = await fn();
    break;
  } catch {
    // next channel
  }
}
if (!browser) throw new Error("Unable to launch Chromium/Chrome/Edge");

const report = { errors: [], checks: {} };
try {
  // 1) Desktop Wide 1440x900
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on("pageerror", (e) => report.errors.push(`1440 pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") report.errors.push(`1440 console: ${m.text()}`);
  });

  await page.goto(baseUrl, { waitUntil: "networkidle", timeout: 20000 });
  await page.waitForSelector(".bunker-canvas", { timeout: 10000 });
  await page.waitForTimeout(1000);

  const initDebug = await page.evaluate(() => window.__bunkerDebug?.getState?.() ?? null);
  report.checks.modularReady = Boolean(initDebug?.canvas?.modularReady);
  report.checks.totalFloors = initDebug?.totalFloors ?? 0;
  report.checks.gatewayRemoved =
    (await page.locator('[data-dock="gateway"]').count()) === 0 &&
    (await page.locator('[data-open="gateway"]').count()) === 0;
  report.checks.gatewayMode = await page.locator("[data-mode-text]").innerText();

  const f1 = await page.locator("canvas").screenshot();
  await page.waitForTimeout(450);
  const f2 = await page.locator("canvas").screenshot();
  report.checks.animated = crypto.createHash("sha256").update(f1).digest("hex") !== crypto.createHash("sha256").update(f2).digest("hex");

  const hudSlop = await page.evaluate(() => {
    const txt = document.body.innerText || "";
    const emojiMatches = txt.match(/\p{Extended_Pictographic}/gu) || [];
    return { emojiCount: emojiMatches.length, hasMiddot: txt.includes("·") };
  });
  report.checks.hudEmojiCount = hudSlop.emojiCount;
  report.checks.hudHasMiddot = hudSlop.hasMiddot;

  // Collect idle yield, unlock B3, upgrade B1, roll 1 free gacha, summon an AI Squad VIP onto B1/B2/B3
  await page.click("[data-collect-idle]");
  await page.waitForTimeout(250);
  await page.click('[data-dock="build"]');
  await page.waitForTimeout(250);
  await page.click('[data-m-unlock="b3"]');
  await page.waitForTimeout(300);
  await page.click('[data-m-upgrade="b1"]');
  await page.waitForTimeout(300);
  await page.click("[data-close-modal]");
  await page.waitForTimeout(250);

  // Roll gacha with free ticket
  await page.click('[data-dock="gacha"]');
  await page.waitForTimeout(250);
  await page.click('[data-gacha-roll="1"]');
  await page.waitForTimeout(600);
  await page.click("[data-close-modal]");
  await page.waitForTimeout(200);

  // Spawn official AI Squad VIP (哈吉米) directly onto B1 + event + focus B1 for crisp showcase screenshot
  await page.evaluate(() => {
    window.__bunkerDebug?.spawnEvent?.();
    window.__bunkerDebug?.spawnVip?.("hajimi", "b1");
    window.__bunkerDebug?.focusFloor?.("b1");
  });
  await page.waitForTimeout(1600);

  const upDebug = await page.evaluate(() => window.__bunkerDebug?.getState?.() ?? null);
  report.checks.depthAfterUnlock = await page.locator("[data-hud-depth]").innerText();
  report.checks.gachaRolls = upDebug?.gachaRolls ?? 0;
  report.checks.hasActiveVip = Boolean(upDebug?.canvas?.hasActiveVip);
  await page.screenshot({ path: path.join(outDir, "bunker-qa-1440.png") });

  // Also capture B3 Lounge + B4 Locked Bulkhead scrolled view so we visually audit lower strata too!
  await page.evaluate(() => {
    window.__bunkerDebug?.focusFloor?.("b3");
  });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(outDir, "bunker-qa-b3-b4.png") });

  // Verify Multi-Month Quests / Season Pass / Lifetime Achievements tabs & Expedition dispatch!
  await page.click('[data-dock="quests"]');
  await page.waitForTimeout(200);
  await page.click("[data-q-checkin]");
  await page.waitForTimeout(250);
  await page.click('[data-qtab="season"]');
  await page.waitForTimeout(200);
  const seasonClaimBtn = page.locator("[data-season-claim]").first();
  if ((await seasonClaimBtn.count()) > 0) {
    await seasonClaimBtn.click();
    await page.waitForTimeout(200);
  }
  await page.click('[data-qtab="achievements"]');
  await page.waitForTimeout(200);
  const achBtn = page.locator("[data-ach-claim]").first();
  if ((await achBtn.count()) > 0) {
    await achBtn.click();
    await page.waitForTimeout(200);
  }
  await page.screenshot({ path: path.join(outDir, "bunker-qa-quests.png") });
  const questSlop = await page.evaluate(() => {
    const txt = document.body.innerText || "";
    const emojiMatches = txt.match(/\p{Extended_Pictographic}/gu) || [];
    return { emojiCount: emojiMatches.length, hasMiddot: txt.includes("·") };
  });
  report.checks.questEmojiCount = questSlop.emojiCount;
  report.checks.questHasMiddot = questSlop.hasMiddot;
  await page.click("[data-close-modal]");
  await page.waitForTimeout(150);

  // Dispatch a 15m expedition inside Crew -> 地心远征
  await page.click('[data-dock="crew"]');
  await page.waitForTimeout(200);
  await page.click('[data-ctab="expeditions"]');
  await page.waitForTimeout(200);
  await page.click('[data-exp-start="exp_15m"]');
  await page.waitForTimeout(250);
  const afterExp = await page.evaluate(() => window.__bunkerDebug?.getState?.() ?? null);
  report.checks.activeExpeditions = afterExp?.activeExpeditions ?? 0;
  report.checks.seasonXp = afterExp?.seasonXp ?? 0;
  report.checks.achievementsTotal = afterExp?.achievementsTotal ?? 0;
  await page.click("[data-close-modal]");
  await page.waitForTimeout(150);

  // Verify Interactive 5-Step Onboarding Tutorial (step 1 -> step 2 highlight -> finish)
  await page.click("[data-open-tutorial]");
  await page.waitForTimeout(250);
  await page.click("[data-tour-next]");
  await page.waitForTimeout(250);
  const tourVisible = await page.locator("[data-tour-card]").isVisible();
  const tourSlop = await page.evaluate(() => {
    const txt = document.querySelector("[data-tour-card]")?.textContent || "";
    const emojiMatches = txt.match(/\p{Extended_Pictographic}/gu) || [];
    return { emojiCount: emojiMatches.length, hasMiddot: txt.includes("·") };
  });
  report.checks.tourVisible = tourVisible;
  report.checks.tourEmojiCount = tourSlop.emojiCount;
  report.checks.tourHasMiddot = tourSlop.hasMiddot;
  await page.screenshot({ path: path.join(outDir, "bunker-qa-tutorial.png") });
  await page.click("[data-tour-skip]");
  await page.waitForTimeout(200);

  // Verify Ranking + Station Co-op Milestones airdrop claim
  await page.click('[data-dock="ranking"]');
  await page.waitForTimeout(200);
  report.checks.rankingRows = await page.locator(".rank-row").count();
  await page.click('[data-rtab="milestones"]');
  await page.waitForTimeout(200);
  await page.click('[data-claim-ms="ms_5m"]');
  await page.waitForTimeout(250);
  await page.click("[data-close-modal]");
  await page.close();

  // 2) Laptop 1280x680 — showcase Crew Roster & AI Squad panel
  const laptop = await browser.newPage({ viewport: { width: 1280, height: 680 } });
  laptop.on("pageerror", (e) => report.errors.push(`1280 pageerror: ${e.message}`));
  laptop.on("console", (m) => {
    if (m.type() === "error") report.errors.push(`1280 console: ${m.text()}`);
  });
  await laptop.goto(baseUrl, { waitUntil: "networkidle", timeout: 20000 });
  await laptop.waitForTimeout(700);
  await laptop.click('[data-dock="crew"]');
  await laptop.waitForTimeout(250);
  await laptop.click('[data-ctab="vips"]');
  await laptop.waitForTimeout(250);
  const modalSlop = await laptop.evaluate(() => {
    const txt = document.body.innerText || "";
    const emojiMatches = txt.match(/\p{Extended_Pictographic}/gu) || [];
    return { emojiCount: emojiMatches.length, hasMiddot: txt.includes("·") };
  });
  report.checks.modalEmojiCount = modalSlop.emojiCount;
  report.checks.modalHasMiddot = modalSlop.hasMiddot;
  await laptop.screenshot({ path: path.join(outDir, "bunker-qa-1280.png") });
  await laptop.close();

  // 3) Mobile 390x844 (verify HUD, bottom-sheet modal, and zero horizontal overflow)
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  mobile.on("pageerror", (e) => report.errors.push(`mobile pageerror: ${e.message}`));
  mobile.on("console", (m) => {
    if (m.type() === "error") report.errors.push(`mobile console: ${m.text()}`);
  });
  await mobile.goto(baseUrl, { waitUntil: "networkidle", timeout: 20000 });
  await mobile.waitForTimeout(800);
  report.checks.mobileOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  await mobile.screenshot({ path: path.join(outDir, "bunker-qa-mobile.png") });
  await mobile.click('[data-dock="quests"]');
  await mobile.waitForTimeout(250);
  report.checks.mobileModalOverflow = await mobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  await mobile.screenshot({ path: path.join(outDir, "bunker-qa-mobile-modal.png") });
  await mobile.close();

  // 4) Embedded Iframe Simulation 1040x640 (?embed=1)
  const embed = await browser.newPage({ viewport: { width: 1040, height: 640 } });
  embed.on("pageerror", (e) => report.errors.push(`embed pageerror: ${e.message}`));
  embed.on("console", (m) => {
    if (m.type() === "error") report.errors.push(`embed console: ${m.text()}`);
  });
  await embed.goto(`${baseUrl}&embed=1`, { waitUntil: "networkidle", timeout: 20000 });
  await embed.waitForTimeout(800);
  await embed.screenshot({ path: path.join(outDir, "bunker-qa-embed.png") });
  await embed.close();
} finally {
  await browser.close();
  await new Promise((r) => server.close(r));
}

console.log(JSON.stringify(report, null, 2));
const failed =
  report.errors.length > 0 ||
  !report.checks.modularReady ||
  report.checks.totalFloors !== 11 ||
  !report.checks.gatewayRemoved ||
  !report.checks.animated ||
  report.checks.hudEmojiCount > 0 ||
  report.checks.hudHasMiddot ||
  report.checks.modalEmojiCount > 0 ||
  report.checks.modalHasMiddot ||
  report.checks.depthAfterUnlock !== "B3" ||
  report.checks.gachaRolls < 1 ||
  !report.checks.hasActiveVip ||
  report.checks.rankingRows !== 10 ||
  !report.checks.tourVisible ||
  report.checks.tourEmojiCount > 0 ||
  report.checks.tourHasMiddot ||
  report.checks.questEmojiCount > 0 ||
  report.checks.questHasMiddot ||
  report.checks.activeExpeditions < 1 ||
  report.checks.seasonXp < 100 ||
  report.checks.achievementsTotal !== 24 ||
  report.checks.mobileOverflow ||
  report.checks.mobileModalOverflow;

if (failed) {
  process.exit(1);
}
