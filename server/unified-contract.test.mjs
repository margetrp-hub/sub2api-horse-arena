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

      // Collect idle yield
      const col = await (await fetch(`${base}/api/v1/game/bunker/collect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      })).json();
      assert.ok(col.data.collected > 0);

      // Trying to skip B3 and unlock B4 fails cleanly
      const skipRes = await fetch(`${base}/api/v1/game/bunker/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ floorId: "b4" }),
      });
      assert.equal(skipRes.status, 400);

      // Unlock B3 (costs 35, triggers first daily upgrade quest bonus +10)
      const u3 = await (await fetch(`${base}/api/v1/game/bunker/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ floorId: "b3" }),
      })).json();
      assert.equal(u3.success, true);
      assert.equal(u3.data.unlocked, true);
      assert.equal(u3.data.questBonus, 10);
      assert.equal(u3.data.engagement.bunker.deepestCode, "B3");

      // Upgrade B1 to Lv.2 (costs 30)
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

      // Daily checkin +15 (idempotent)
      const ck = await (await fetch(`${base}/api/v1/game/engagement/checkin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      })).json();
      assert.equal(ck.data.awardedPoints, 15);

      // Deep idle gameplay: tech upgrade, crew assign, gacha roll, AI VIP greet, station milestone airdrop
      const techRes = await (await fetch(`${base}/api/v1/game/bunker/tech/upgrade`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ techId: "battery" }),
      })).json();
      assert.equal(techRes.success, true);
      assert.equal(techRes.data.newLevel, 1);

      const assignRes = await (await fetch(`${base}/api/v1/game/bunker/crew/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ crewId: "tea_ju", floorId: "b3" }),
      })).json();
      assert.equal(assignRes.success, true);

      const gachaRes = await (await fetch(`${base}/api/v1/game/bunker/gacha/roll`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: 1 }),
      })).json();
      assert.equal(gachaRes.success, true);
      assert.equal(gachaRes.data.rewards.length, 1);

      const vipRes = await (await fetch(`${base}/api/v1/game/bunker/vip/greet`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vipId: "hajimi", useInvite: true }),
      })).json();
      assert.equal(vipRes.success, true);
      assert.ok(vipRes.data.awardedPoints >= 18);

      const msRes = await (await fetch(`${base}/api/v1/game/bunker/milestone/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tierId: "ms_5m", stationTokens: 12_000_000 }),
      })).json();
      assert.equal(msRes.success, true);
      assert.equal(msRes.data.claimed, true);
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

test("multi-month progression: streak, season pass, expeditions, achievements, floor milestones, and era ascension", async () => {
  const store = createEngagementStore();
  const t0 = new Date("2026-12-20T04:00:00Z");

  // Day 1 checkin -> streak 1, +60 season XP
  const d1 = store.checkin("u:99", "长线堡主", t0);
  assert.equal(d1.awardedPoints, 15);
  assert.equal(d1.engagement.bunker.streak.current, 1);
  assert.equal(d1.engagement.bunker.season.xp, 60);

  // Day 2 consecutive checkin -> streak 2, +18 pts, total 120 XP -> Season Lv.1 unlocked!
  const t1 = new Date(t0.getTime() + 86400 * 1000);
  const d2 = store.checkin("u:99", "长线堡主", t1);
  assert.equal(d2.awardedPoints, 18);
  assert.equal(d2.engagement.bunker.streak.current, 2);
  assert.equal(d2.engagement.bunker.season.level, 1);

  // Claim Season Pass Lv.1 reward
  const spClaim = store.claimSeasonReward("u:99", 1, "长线堡主", t1);
  assert.equal(spClaim.claimed, true);

  // Start a 15m expedition with wrench_qiang, verify early claim rejected, then claim after 16m
  const expStart = store.startExpedition("u:99", "exp_15m", "wrench_qiang", "长线堡主", t1);
  assert.equal(expStart.started, true);
  const expId = expStart.expedition.id;
  assert.throws(() => store.claimExpedition("u:99", expId, "长线堡主", t1));
  const tAfterExp = new Date(t1.getTime() + 16 * 60 * 1000);
  const expClaim = store.claimExpedition("u:99", expId, "长线堡主", tAfterExp);
  assert.equal(expClaim.claimed, true);
  assert.ok(expClaim.awardedPoints >= 35);

  // Unlock B3 -> unlocks achievement ach_depth_b3, claim it for permanent +2%
  const u3 = store.unlockFloor("u:99", "b3", "长线堡主", tAfterExp);
  assert.equal(u3.unlocked, true);
  const achRes = store.claimAchievement("u:99", "ach_depth_b3", "长线堡主", tAfterExp);
  assert.equal(achRes.claimed, true);
  assert.equal(achRes.engagement.bunker.codex.achievementBonusPct, 2);

  // Push prosperity via deep unlocks/upgrades to trigger Era 2 Ascension & Star Relic upgrade
  for (let i = 0; i < 6; i += 1) {
    store.claimStationMilestone("u:99", ["ms_5m", "ms_20m", "ms_60m", "ms_150m", "ms_400m", "ms_1b"][i], 1_500_000_000, "长线堡主", tAfterExp);
  }
  store.unlockFloor("u:99", "b4", "长线堡主", tAfterExp);
  store.unlockFloor("u:99", "b5", "长线堡主", tAfterExp);
  // Upgrade B1 to Lv.5 to verify 5-level milestone x1.5
  for (let lv = 2; lv <= 5; lv += 1) {
    const r = store.upgradeFloor("u:99", "b1", "长线堡主", tAfterExp);
    if (lv === 5) {
      assert.equal(r.hitMilestone, true);
      assert.equal(r.milestoneMult, 1.5);
    }
  }
  const asc = store.ascendBunker("u:99", "长线堡主", tAfterExp);
  assert.equal(asc.ascended, true);
  assert.equal(asc.newEra, 2);
  assert.ok(asc.gainCores >= 3);
  // Floor maxLevel rose from 10 to 15 and achievements/crew were preserved!
  const b1After = asc.engagement.bunker.floors.find((f) => f.id === "b1");
  assert.equal(b1After.maxLevel, 15);
  assert.equal(asc.engagement.bunker.achievements.claimedCount, 1);

  const relicRes = store.upgradeRelic("u:99", "relic_drill", "长线堡主", tAfterExp);
  assert.equal(relicRes.upgraded, true);
  assert.equal(relicRes.newLevel, 1);
});

test("6-pillar expanded gameplay: Fever 2x, AI Advisor, Crew Synergy, Chip Sets & Forge, Alchemy, Neighbor Visit & Wonder", async () => {
  const store = createEngagementStore();
  // 02:30 Shanghai time (18:30 UTC prev day) -> triggers Night Owl +15%
  const tNight = new Date("2026-12-19T18:30:00Z");

  // Give player u:101 ample points via weekly station milestones to test all systems cleanly
  for (const ms of ["ms_5m", "ms_20m", "ms_60m", "ms_150m", "ms_400m", "ms_1b"]) {
    store.claimStationMilestone("u:101", ms, 2_000_000_000, "王牌堡主", tNight);
  }
  // Create real neighbor u:202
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

  // 2. AI Squad Affinity & B1 Chief Resident Advisor signing (cmei -> -8% build discount & +15% yield)
  assert.throws(() => store.setAdvisorVip("u:101", "cmei", "王牌堡主", tNight));
  store.giftAiVip("u:101", "cmei", "王牌堡主", tNight);
  const g2 = store.giftAiVip("u:101", "cmei", "王牌堡主", tNight);
  assert.ok(g2.affinityLevel >= 3);
  assert.equal(g2.canSignAdvisor, true);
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
  assert.equal(u202View.gamePoints, 80 + 15 + 15); // 80 start + 15 checkin + 15 neighbor gift!
  assert.equal(u202View.bunker.social.recentLogs.length, 1);

  // 6. Server-wide Weekly Wonder contribute & tier 1 chest claim via HTTP routes
  const app = createApp(
    { source: "newapi", host: "127.0.0.1", port: 0, baseUrl: "", accessToken: "", userId: "", timeoutMs: 1000, cacheMs: 1000, timezoneOffsetMinutes: 480, corsOrigins: ["*"] },
    async () => [],
    async () => ({ id: 101, name: "王牌堡主" }),
    undefined,
    undefined,
    store,
  );
  await withServer(app, async (base) => {
    const contrib = await (await fetch(`${base}/api/v1/game/bunker/wonder/contribute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stationTokens: 500_000_000 }),
    })).json();
    assert.equal(contrib.success, true);
    assert.ok(contrib.data.engagement.bunker.wonder.progress >= 1000);

    const claimW = await (await fetch(`${base}/api/v1/game/bunker/wonder/claim`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tier: 1, stationTokens: 500_000_000 }),
    })).json();
    assert.equal(claimW.success, true);
    assert.equal(claimW.data.claimed, true);

    const visitHttp = await (await fetch(`${base}/api/v1/game/bunker/visit?targetUserId=999&targetName=路人大佬`)).json();
    assert.equal(visitHttp.success, true);
    assert.equal(visitHttp.data.name, "路人大佬");
    assert.ok(visitHttp.data.floors.length === 11);
  });
});
