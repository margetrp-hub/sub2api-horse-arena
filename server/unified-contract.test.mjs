import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import fs from "node:fs";

import { createApp } from "./index.mjs";
import { createEngagementStore } from "./engagement-store.mjs";

async function withServer(app, fn) {
  const server = http.createServer((req, res) => app(req, res));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    return await fn(base);
  } finally {
    await new Promise((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  }
}

test("unified /api/v1/game/* contract exposes bunker & ranking capabilities for both sub2api and newapi", async () => {
  const now = Math.floor(Date.now() / 1000);
  for (const source of ["sub2api", "newapi"]) {
    const config = {
      source,
      host: "127.0.0.1",
      port: 0,
      baseUrl: "https://newapi.example.com",
      accessToken: "newapi-key",
      userId: "1",
      sub2ApiBaseUrl: "https://sub2api.example.com",
      sub2ApiAdminApiKey: "sub2api-key",
      timeoutMs: 1000,
      cacheMs: 1000,
      timezoneOffsetMinutes: 480,
      corsOrigins: ["http://127.0.0.1:5173"],
    };
    const app = createApp(config, async () => [
      { userId: 7, username: "horse7@example.com", modelName: "gpt-5", createdAt: now - 60, tokenUsed: 98000, count: 12 },
    ]);

    await withServer(app, async (base) => {
      const cap = await (await fetch(`${base}/api/v1/game/capabilities`)).json();
      assert.equal(cap.success, true);
      assert.equal(cap.data.source, source);
      assert.equal(cap.data.features.ranking, true);
      assert.equal(cap.data.features.bunker, true);

      const rank = await (await fetch(`${base}/api/v1/game/ranking?period=week&limit=10`)).json();
      assert.equal(rank.success, true);
      assert.equal(rank.data.users[0].tokens, 98000);
    });
  }
});

test("multi-floor bunker progression supports floor unlock, sequential digging, point upgrades, idle collect and persistence", async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "haolema-bunker-"));
  const storePath = path.join(tmpDir, "engagement.json");
  try {
    const config = {
      source: "newapi",
      host: "127.0.0.1",
      port: 0,
      baseUrl: "",
      accessToken: "",
      userId: "",
      timeoutMs: 1000,
      cacheMs: 1000,
      timezoneOffsetMinutes: 480,
      corsOrigins: ["*"],
    };
    const app = createApp(
      config,
      async () => [],
      async () => ({ id: 42, name: "堡主42" }),
      undefined,
      undefined,
      createEngagementStore({ filePath: storePath }),
    );

    await withServer(app, async (base) => {
      const init = await (await fetch(`${base}/api/v1/game/bunker`)).json();
      assert.equal(init.success, true);
      assert.equal(init.data.gamePoints, 80);
      assert.equal(init.data.bunker.deepestCode, "B2");
      assert.equal(init.data.bunker.totalFloors, 11);
      assert.ok(init.data.bunker.pendingCollect > 0);

      // Collect idle yield (~35 pts -> 115 pts) + checkin (+15 -> 130 pts) so B3 (120 pts) is affordable on Day 1!
      const col = await (await fetch(`${base}/api/v1/game/bunker/collect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      })).json();
      assert.ok(col.data.collected > 0);

      // Daily checkin +15 (idempotent)
      const ck = await (await fetch(`${base}/api/v1/game/engagement/checkin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      })).json();
      assert.equal(ck.data.awardedPoints, 15);

      // Trying to skip B3 and unlock B4 fails cleanly
      const skipRes = await fetch(`${base}/api/v1/game/bunker/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ floorId: "b4" }),
      });
      assert.equal(skipRes.status, 400);

      // Unlock B3 (costs 120, triggers first daily upgrade quest bonus +10 and lifts prosperity >= 360)
      const u3 = await (await fetch(`${base}/api/v1/game/bunker/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ floorId: "b3" }),
      })).json();
      assert.equal(u3.success, true);
      assert.equal(u3.data.unlocked, true);
      assert.equal(u3.data.questBonus, 10);
      assert.equal(u3.data.engagement.bunker.deepestCode, "B3");

      // Claim Tier 1 weekly station milestone (500M + prosperity >= 360) -> +45 pts
      const msRes = await (await fetch(`${base}/api/v1/game/bunker/milestone/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tierId: "ms_500m", stationTokens: 1_200_000_000 }),
      })).json();
      assert.equal(msRes.success, true);
      assert.equal(msRes.data.claimed, true);

      // Greet VIP + free Fever 2x to gather enough points to upgrade B1 (75 pts) & battery tech (70 pts)
      const vipRes = await (await fetch(`${base}/api/v1/game/bunker/vip/greet`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vipId: "hajimi", useInvite: true }),
      })).json();
      assert.equal(vipRes.success, true);
      assert.ok(vipRes.data.awardedPoints >= 18);

      const gachaRes = await (await fetch(`${base}/api/v1/game/bunker/gacha/roll`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: 1 }),
      })).json();
      assert.equal(gachaRes.success, true);
      assert.equal(gachaRes.data.rewards.length, 1);

      const assignRes = await (await fetch(`${base}/api/v1/game/bunker/crew/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ crewId: "tea_ju", floorId: "b3" }),
      })).json();
      assert.equal(assignRes.success, true);

      // Upgrade B1 to Lv.2 (costs 75)
      const up1 = await (await fetch(`${base}/api/v1/game/bunker/upgrade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ floorId: "b1" }),
      })).json();
      assert.equal(up1.success, true);
      assert.equal(up1.data.newLevel, 2);

      // Trigger survival event (B2 steam vent +3)
      const ev = await (await fetch(`${base}/api/v1/game/bunker/event`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "steam_vent" }),
      })).json();
      assert.equal(ev.data.awardedPoints, 3);

      // Claim ach_depth_b3 (+35 pts) + free stress test (+15 pts) + free alchemy (+20+ pts) -> fund battery tech (70 pts)
      await fetch(`${base}/api/v1/game/bunker/achievement/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ achievementId: "ach_depth_b3" }),
      });
      await fetch(`${base}/api/v1/game/bunker/stress-test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      await fetch(`${base}/api/v1/game/bunker/alchemy/brew`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ temp: "balanced", context: "128k", batch: "steady" }),
      });

      const techRes = await (await fetch(`${base}/api/v1/game/bunker/tech/upgrade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ techId: "battery" }),
      })).json();
      assert.equal(techRes.success, true);
      assert.equal(techRes.data.newLevel, 1);
    });

    // Reload from disk to verify persistence
    const reloaded = createEngagementStore({ filePath: storePath });
    const view = reloaded.getView("u:42", "堡主42");
    assert.equal(view.bunker.deepestCode, "B3");
    assert.equal(view.bunker.floors.find((f) => f.id === "b1").level, 2);
    assert.equal(view.bunker.tech.find((t) => t.id === "battery").level, 1);
    assert.equal(view.bunker.codex.vipsMet, 1);
    assert.equal(view.bunker.gacha.totalRolls, 1);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("multi-month progression: streak, season pass (300 XP/lv), expeditions, achievements, floor milestones, and era ascension", async () => {
  const store = createEngagementStore();
  const t0 = new Date("2026-12-20T04:00:00Z");

  // Day 1 checkin -> streak 1, +120 season XP (still Lv.0 since 300 XP/level!)
  const d1 = store.checkin("u:99", "长线堡主", t0);
  assert.equal(d1.awardedPoints, 15);
  assert.equal(d1.engagement.bunker.streak.current, 1);
  assert.equal(d1.engagement.bunker.season.xp, 120);
  assert.equal(d1.engagement.bunker.season.level, 0);

  // Day 2 & Day 3 consecutive checkins -> 360 XP -> Season Lv.1 unlocked!
  const t1 = new Date(t0.getTime() + 86400 * 1000);
  const d2 = store.checkin("u:99", "长线堡主", t1);
  assert.equal(d2.awardedPoints, 18);
  assert.equal(d2.engagement.bunker.streak.current, 2);
  const t2 = new Date(t1.getTime() + 86400 * 1000);
  const d3 = store.checkin("u:99", "长线堡主", t2);
  assert.equal(d3.engagement.bunker.season.level, 1);

  // Claim Season Pass Lv.1 reward
  const spClaim = store.claimSeasonReward("u:99", 1, "长线堡主", t2);
  assert.equal(spClaim.claimed, true);

  // Start a 15m expedition with wrench_qiang, verify early claim rejected, then claim after 16m
  const expStart = store.startExpedition("u:99", "exp_15m", "wrench_qiang", "长线堡主", t2);
  assert.equal(expStart.started, true);
  const expId = expStart.expedition.id;
  assert.throws(() => store.claimExpedition("u:99", expId, "长线堡主", t2));
  const tAfterExp = new Date(t2.getTime() + 16 * 60 * 1000);
  const expClaim = store.claimExpedition("u:99", expId, "长线堡主", tAfterExp);
  assert.equal(expClaim.claimed, true);
  assert.ok(expClaim.awardedPoints >= 40);

  // Unlock B3 (120 pts) -> unlocks achievement ach_depth_b3, claim it for permanent +2%
  const u3 = store.unlockFloor("u:99", "b3", "长线堡主", tAfterExp);
  assert.equal(u3.unlocked, true);
  const achRes = store.claimAchievement("u:99", "ach_depth_b3", "长线堡主", tAfterExp);
  assert.equal(achRes.claimed, true);
  assert.equal(achRes.engagement.bunker.codex.achievementBonusPct, 2);

  // Simulate multi-week offline growth across days to legitimately reach B1 Lv.5 + Era 2 Ascension (Prosperity >= 1800)
  let simTime = new Date(tAfterExp.getTime());
  for (let day = 1; day <= 35; day += 1) {
    simTime = new Date(simTime.getTime() + 86400 * 1000);
    store.checkin("u:99", "长线堡主", simTime);
    store.collectIdleYield("u:99", "长线堡主", simTime);
    const v = store.getView("u:99", "长线堡主", simTime);
    // Unlock next floor or upgrade cheapest unlocked floor when affordable
    const nextLocked = v.bunker.floors.find((f) => !f.unlocked);
    if (nextLocked && v.gamePoints >= nextLocked.discountedUnlockCost) {
      store.unlockFloor("u:99", nextLocked.id, "长线堡主", simTime);
    } else {
      const upTarget = v.bunker.floors
        .filter((f) => f.unlocked && f.nextUpgradeCost !== null && v.gamePoints >= f.nextUpgradeCost)
        .sort((a, b) => a.nextUpgradeCost - b.nextUpgradeCost)[0];
      if (upTarget) store.upgradeFloor("u:99", upTarget.id, "长线堡主", simTime);
    }
    const v2 = store.getView("u:99", "长线堡主", simTime);
    if (v2.bunker.prestige.canAscend && (v2.bunker.floors.find((f) => f.id === "b1")?.level ?? 0) >= 5) {
      break;
    }
  }
  const preAsc = store.getView("u:99", "长线堡主", simTime);
  const b1Before = preAsc.bunker.floors.find((f) => f.id === "b1");
  assert.ok(b1Before.level >= 5, `expected b1 >= Lv.5, got ${b1Before.level}`);
  assert.ok(b1Before.milestoneMult >= 1.5);
  assert.equal(preAsc.bunker.prestige.canAscend, true);

  const asc = store.ascendBunker("u:99", "长线堡主", simTime);
  assert.equal(asc.ascended, true);
  assert.equal(asc.newEra, 2);
  assert.ok(asc.gainCores >= 3);
  const b1After = asc.engagement.bunker.floors.find((f) => f.id === "b1");
  assert.equal(b1After.maxLevel, 15);
  assert.equal(asc.engagement.bunker.achievements.claimedCount, 1);

  const relicRes = store.upgradeRelic("u:99", "relic_drill", "长线堡主", simTime);
  assert.equal(relicRes.upgraded, true);
  assert.equal(relicRes.newLevel, 1);
});

test("6-pillar expanded gameplay: Fever 2x, AI Advisor, Crew Synergy, Chip Sets & Forge, Alchemy, Neighbor Visit & Wonder", async () => {
  const store = createEngagementStore();
  // 02:30 Shanghai time (18:30 UTC prev day) -> triggers Night Owl +15%
  const tNight = new Date("2026-12-19T18:30:00Z");

  // Simulate a few days of idle farming so u:101 has legitimate points for testing all 6 pillars
  let curT = new Date(tNight.getTime() - 6 * 86400 * 1000);
  for (let d = 0; d < 6; d += 1) {
    curT = new Date(curT.getTime() + 86400 * 1000);
    store.checkin("u:101", "王牌堡主", curT);
    store.collectIdleYield("u:101", "王牌堡主", curT);
  }
  // Create real neighbor u:202 on tNight
  store.checkin("u:202", "隔壁老马", tNight);

  const baseView = store.getView("u:101", "王牌堡主", tNight);
  assert.equal(baseView.bunker.nightOwlActive, true);
  const preFeverYield = baseView.bunker.hourlyYield;

  // 1. Stress Test activates 10m 2x Fever Overdrive and doubles hourlyYield!
  const stress = store.startStressTest("u:101", "王牌堡主", tNight);
  assert.equal(stress.started, true);
  assert.equal(stress.cost, 0);
  assert.equal(stress.engagement.bunker.fever.active, true);
  assert.equal(stress.engagement.bunker.hourlyYield, preFeverYield * 2);

  // Crisis event overload_429 works & benefits from 2x Fever
  const crisis = store.handleBunkerEvent("u:101", "overload_429", "王牌堡主", tNight);
  assert.ok(crisis.awardedPoints >= 16);

  // 2. AI Squad Affinity & B1 Chief Resident Advisor signing (needs Lv.3 = 100 XP: 3 gifts on day 1 = 75 + greet = 105!)
  assert.throws(() => store.setAdvisorVip("u:101", "cmei", "王牌堡主", tNight));
  store.giftAiVip("u:101", "cmei", "王牌堡主", tNight);
  store.giftAiVip("u:101", "cmei", "王牌堡主", tNight);
  store.giftAiVip("u:101", "cmei", "王牌堡主", tNight);
  // 4th gift on same day is blocked by daily cap (3/day)!
  assert.throws(() => store.giftAiVip("u:101", "cmei", "王牌堡主", tNight));
  store.greetAiVip("u:101", "cmei", true, "王牌堡主", tNight);
  const adv = store.setAdvisorVip("u:101", "cmei", "王牌堡主", tNight);
  assert.equal(adv.advisorVipId, "cmei");
  assert.equal(adv.engagement.bunker.advisorVipId, "cmei");

  // 3. Crew Duo Synergy: upgrade B1 to Lv.3 (2 crew slots), recruit code_xiaoma, pair with tea_ju on B1 -> syn_tea_code active!
  store.upgradeFloor("u:101", "b1", "王牌堡主", tNight);
  store.upgradeFloor("u:101", "b1", "王牌堡主", tNight);
  store.recruitCrew("u:101", "code_xiaoma", "王牌堡主", tNight);
  store.assignCrew("u:101", "tea_ju", "b1", "王牌堡主", tNight);
  const synRes = store.assignCrew("u:101", "code_xiaoma", "b1", "王牌堡主", tNight);
  const teaSyn = synRes.engagement.bunker.synergies.find((s) => s.id === "syn_tea_code");
  assert.equal(teaSyn.active, true);
  assert.equal(teaSyn.activeFloor, "b1");

  // 4. Alchemy Furnace: 1st brew free, unlocks recipe in codex (+2% permanent yield)
  const brew1 = store.brewAlchemy("u:101", { temp: "strict", context: "2m", batch: "steady" }, "王牌堡主", tNight);
  assert.equal(brew1.brewed, true);
  assert.equal(brew1.isNew, true);
  assert.equal(brew1.engagement.bunker.alchemy.discoveredCount, 1);
  assert.equal(brew1.engagement.bunker.alchemy.codexBonusPct, 2);

  // 5. Neighbor Visit & Mutual Help: visit u:202, help u:202 -> visitor gets points & u:202 receives +15 pts + neighborLog!
  const nb = store.getNeighborBunker("u:101", "202", "隔壁老马", tNight);
  assert.equal(nb.name, "隔壁老马");
  assert.equal(nb.helpedToday, false);
  const help = store.helpNeighbor("u:101", "202", "隔壁老马", "王牌堡主", tNight);
  assert.equal(help.helped, true);
  assert.equal(help.neighbor.helpedToday, true);
  const u202View = store.getView("u:202", "隔壁老马", tNight);
  assert.equal(u202View.gamePoints, 80 + 15 + 15);
  assert.equal(u202View.bunker.social.recentLogs.length, 1);

  // 6. Server-wide Weekly Wonder contribute (2x 60 = 120 meets Stage 1 minContrib!) & claim via HTTP routes
  const app = createApp(
    { source: "newapi", host: "127.0.0.1", port: 0, baseUrl: "", accessToken: "", userId: "", timeoutMs: 1000, cacheMs: 1000, timezoneOffsetMinutes: 480, corsOrigins: ["*"] },
    async () => [],
    async () => ({ id: 101, name: "王牌堡主" }),
    undefined,
    undefined,
    store,
  );
  await withServer(app, async (base) => {
    const contrib1 = await (await fetch(`${base}/api/v1/game/bunker/wonder/contribute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stationTokens: 1_500_000_000 }),
    })).json();
    assert.equal(contrib1.success, true);
    assert.ok(contrib1.data.engagement.bunker.wonder.progress >= 2500);

    // After only 1 contribution (60 < 120 minContrib), Stage 1 claim is strictly rejected!
    const earlyClaim = await fetch(`${base}/api/v1/game/bunker/wonder/claim`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tier: 1, stationTokens: 1_500_000_000 }),
    });
    assert.equal(earlyClaim.status, 400);

    // 2nd contribution reaches 120 -> Stage 1 chest unlocks cleanly!
    await fetch(`${base}/api/v1/game/bunker/wonder/contribute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stationTokens: 1_500_000_000 }),
    });
    const claimW = await (await fetch(`${base}/api/v1/game/bunker/wonder/claim`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tier: 1, stationTokens: 1_500_000_000 }),
    })).json();
    assert.equal(claimW.success, true);
    assert.equal(claimW.data.claimed, true);

    const visitHttp = await (await fetch(`${base}/api/v1/game/bunker/visit?targetUserId=999&targetName=路人大佬`)).json();
    assert.equal(visitHttp.success, true);
    assert.equal(visitHttp.data.name, "路人大佬");
    assert.ok(visitHttp.data.floors.length === 11);
  });
});

test("anti-avalanche pacing: brand-new player on 17.48B live server cannot sweep all rewards on Day 1", async () => {
  const store = createEngagementStore();
  const now = new Date("2026-12-21T04:00:00Z");
  const liveTokens = 17_480_000_000; // Real ohlao.cfd weekly traffic

  const fresh = store.getView("u:777", "萌新堡主", now, liveTokens);
  // 1. Wonder progress does NOT overflow Stage 3 (18000) or Stage 4 (40000) on live 17.48B traffic!
  assert.ok(fresh.bunker.wonder.progress > 10000 && fresh.bunker.wonder.progress < 15000);
  // 2. Zero Wonder tiers are claimable with 0 personal contribution!
  assert.equal(fresh.bunker.wonder.tiers.filter((t) => t.claimable).length, 0);
  assert.throws(() => store.claimWonderTier("u:777", 1, liveTokens, "萌新堡主", now));
  // 3. Even Tier 1 Station Airdrop (minProsperity 360) is locked until player actually upgrades/digs!
  assert.ok(fresh.bunker.prosperity < 360);
  assert.throws(() => store.claimStationMilestone("u:777", "ms_500m", liveTokens, "萌新堡主", now));
  assert.throws(() => store.claimStationMilestone("u:777", "ms_15b", liveTokens, "萌新堡主", now));

  // 4. Simulate realistic Day 1 full loop: collect idle + checkin + dig B3 + claim Tier 1 airdrop + 2 free rolls + free stress + free alchemy
  store.collectIdleYield("u:777", "萌新堡主", now);
  store.checkin("u:777", "萌新堡主", now);
  store.unlockFloor("u:777", "b3", "萌新堡主", now);
  store.claimStationMilestone("u:777", "ms_500m", liveTokens, "萌新堡主", now);
  // Tier 2 (minProsperity 560) STILL locked on Day 1!
  assert.throws(() => store.claimStationMilestone("u:777", "ms_2b", liveTokens, "萌新堡主", now));
  store.rollGacha("u:777", 1, "萌新堡主", now);
  store.rollGacha("u:777", 1, "萌新堡主", now);
  store.startStressTest("u:777", "萌新堡主", now);
  store.brewAlchemy("u:777", { temp: "balanced", context: "128k", batch: "steady" }, "萌新堡主", now);

  const endDay1 = store.getView("u:777", "萌新堡主", now, liveTokens);
  // Day 1 ends cleanly at Season Lv.1 (NOT Lv.10+ or Lv.30!) and CANNOT ascend yet!
  assert.ok(endDay1.bunker.season.level >= 1 && endDay1.bunker.season.level <= 2, `Day 1 season level=${endDay1.bunker.season.level}`);
  assert.equal(endDay1.bunker.prestige.canAscend, false);
  assert.equal(endDay1.bunker.deepestCode, "B3");
});

test("API top-model mapping drives favorite AI squad affinity (+50% points & 2x bond)", async () => {
  const { mapModelToSquadVip, buildRankingSnapshot } = await import("./normalize.mjs");
  assert.equal(mapModelToSquadVip("claude-sonnet-4-5")?.vipId, "cmei");
  assert.equal(mapModelToSquadVip("gemini-2.5-pro")?.vipId, "gmei");
  assert.equal(mapModelToSquadVip("deepseek-r1")?.vipId, "dafeiyu");
  assert.equal(mapModelToSquadVip("gpt-5")?.vipId, "hajimi");
  assert.equal(mapModelToSquadVip("kimi-k2")?.vipId, "kmei");
  assert.equal(mapModelToSquadVip("doubao-1.5-pro")?.vipId, "doubao");

  const nowSec = Math.floor(Date.now() / 1000);
  const snap = buildRankingSnapshot({
    rows: [
      { userId: 88, username: "alice", modelName: "claude-sonnet-4", createdAt: nowSec - 10, tokenUsed: 5_000_000, count: 40 },
      { userId: 88, username: "alice", modelName: "gpt-5", createdAt: nowSec - 20, tokenUsed: 1_000_000, count: 10 },
    ],
    currentUser: { id: 88, name: "alice" },
    source: "sub2api",
  });
  assert.equal(snap.current_user.top_model, "claude-sonnet-4");
  assert.equal(snap.current_user.favorite_vip_id, "cmei");
  assert.equal(snap.station_favorite_vip_id, "cmei");

  const store = createEngagementStore();
  const base = store.greetAiVip("u:88a", "cmei", false, "普通堡主", new Date(), false);
  const fav = store.greetAiVip("u:88b", "cmei", false, "主力模型堡主", new Date(), true);
  assert.equal(fav.favoriteMatch, true);
  assert.ok(fav.awardedPoints > base.awardedPoints);
  const baseAff = base.engagement.bunker.vips.find((v) => v.id === "cmei").affinityXp;
  const favAff = fav.engagement.bunker.vips.find((v) => v.id === "cmei").affinityXp;
  assert.equal(favAff - baseAff, 20);
});
