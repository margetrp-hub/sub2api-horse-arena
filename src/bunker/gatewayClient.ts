import { dailyTitle } from "../data/dailyTitles";
import {
  ACHIEVEMENT_DEFS,
  AFFINITY_THRESHOLDS,
  AI_SQUAD_CATALOG,
  ALCHEMY_COSTS,
  ALCHEMY_RECIPES,
  CHIP_CATALOG,
  CHIP_SET_DEFS,
  CHIP_UPGRADE_COSTS,
  CREW_CATALOG,
  CREW_SYNERGY_DEFS,
  ERA_TITLES,
  EXPEDITION_DEFS,
  FLOOR_CATALOG,
  GACHA_SINGLE_COST,
  GACHA_TEN_COST,
  MAX_DAILY_ALCHEMY,
  MAX_DAILY_STRESS_TESTS,
  MAX_DAILY_VIP_GIFTS,
  MAX_DAILY_WONDER_CONTRIBS,
  RELIC_CATALOG,
  SEASON_MAX_LEVEL,
  SEASON_XP_PER_LEVEL,
  STATION_MILESTONE_DEFS,
  STRESS_TEST_COSTS,
  TECH_CATALOG,
  VIP_GIFT_COST,
  WONDER_CONTRIBUTE_COST,
  WONDER_TIERS,
  computeWonderTokenBoost,
  floorMaxLevelForEra,
  floorMilestoneMultiplier,
  floorUpgradeCostForLevel,
  mapModelToSquadVip,
  nextFloorMilestone,
  seasonRewardForLevel,
} from "./catalog";
import type {
  BrandRuntimeConfig,
  BunkerAppData,
  BunkerEventKind,
  BunkerFloorState,
  BunkerPlayer,
  BunkerRankingSnapshot,
  ChipSetId,
  FloorId,
  GachaRewardItem,
  GatewayCapabilities,
  GatewayMode,
  NeighborBunkerSnapshot,
  Rarity,
  RankingPeriod,
  UndergroundFloorId,
} from "./types";

type RuntimeConf = {
  apiBase?: string;
  rankingPath?: string;
  pollMs?: number;
  source?: string;
  brand?: {
    emblem?: string;
    title?: string;
    pointsLabel?: string;
  };
};

const EVENT_REWARDS: Record<BunkerEventKind, { points: number; label: string; ticketChance?: number; shardChance?: number }> = {
  steam_vent: { points: 3, label: "液冷铜管泄压散热" },
  feed_coffee: { points: 2, label: "投喂冰红茶提神" },
  mine_crystal: { points: 5, label: "深层采集高能算力晶石" },
  pet_cat: { points: 2, label: "B3 撸沙发招财橘猫" },
  overload_429: { points: 8, label: "镇压 429 洪峰过载", ticketChance: 0.35 },
  crawler_mole: { points: 7, label: "驱逐算力爬虫地鼠", shardChance: 0.45 },
};

function affinityProgressForXp(xp = 0): { level: number; nextXp: number } {
  let lv = 1;
  for (let i = 1; i < AFFINITY_THRESHOLDS.length; i += 1) {
    if (xp >= AFFINITY_THRESHOLDS[i]) lv = i + 1;
  }
  return { level: lv, nextXp: lv < 10 ? AFFINITY_THRESHOLDS[lv] : AFFINITY_THRESHOLDS[9] };
}

function isNightOwlNow(nowMs = Date.now()): boolean {
  const h = new Date(nowMs).getHours();
  return h >= 0 && h < 6;
}

const DEMO_USERS = [
  { userId: 101, name: "马力全开", tokens: 8_884_200, requests: 4120 },
  { userId: 102, name: "深地掘进王", tokens: 5_541_800, requests: 2890 },
  { userId: 103, name: "液冷老工程师", tokens: 3_926_000, requests: 1940 },
  { userId: 104, name: "不睡觉的马", tokens: 2_684_000, requests: 1520 },
  { userId: 105, name: "算力矿主", tokens: 1_842_000, requests: 980 },
  { userId: 106, name: "我的地堡", tokens: 2_496_500, requests: 1140, self: true },
  { userId: 107, name: "冰红茶续命", tokens: 842_100, requests: 530 },
  { userId: 108, name: "街角打工马", tokens: 615_000, requests: 410 },
  { userId: 109, name: "扭蛋欧皇", tokens: 438_900, requests: 295 },
  { userId: 110, name: "佛系养马人", tokens: 294_000, requests: 190 },
];

const STAR_SHARDS = [0, 2, 4, 6, 10];
const LOCAL_KEY = "oh_haolema_bunker_v4";
const GUEST_KEY = "oh_haolema_guest_id";

interface LocalExpedition {
  id: string;
  missionId: string;
  crewId: string;
  startedAt: number;
  endsAt: number;
}

interface LocalBunkerSave {
  day: string;
  weekKey: string;
  points: number;
  checkin: boolean;
  bossPoke: boolean;
  kudosGive: boolean;
  eventsHandled: number;
  upgradesToday: number;
  stationKudos: Record<string, number>;
  floors: Record<string, { unlocked: boolean; level: number; chips: string[] }>;
  crew: Record<string, { stars: number; shards: number; assignedFloor: UndergroundFloorId | "" }>;
  chips: Record<string, { count: number; level: number }>;
  tech: Record<string, number>;
  vipsMet: Record<string, number>;
  gacha: { tickets: number; totalRolls: number; pitySr: number; pitySsr: number };
  vipInvites: number;
  activeVipBuffUntil: number;
  activeVipBuffPct: number;
  claimedMilestones: Record<string, string[]>;
  lastCollectAt: number;
  era: number;
  starCores: number;
  totalStarCoresEarned: number;
  relics: Record<string, number>;
  expeditions: LocalExpedition[];
  streak: { current: number; best: number; totalCheckins: number; lastDay: string; monthlyMedals: number };
  season: { monthKey: string; xp: number; claimedLevels: number[]; completedSeasons: number };
  stats: { lifetimePoints: number; totalUpgrades: number; expeditionsDone: number; eventsTotal: number; vipsTotal: number };
  claimedAchievements: string[];
  vipAffinity: Record<string, number>;
  advisorVipId: string;
  feverUntil: number;
  stressTestsToday: number;
  alchemyToday: number;
  vipGiftsToday: number;
  wonderContribsToday: number;
  alchemyCodex: Record<string, number>;
  alchemyBuffUntil: number;
  alchemyBuffPct: number;
  helpedTargetsToday: string[];
  neighborLogs: string[];
  wonderContributed: number;
  claimedWonderTiers: Record<string, number[]>;
}

function shanghaiDayKey(nowMs = Date.now()): string {
  return new Date(nowMs + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

function shanghaiMonthKey(nowMs = Date.now()): string {
  return shanghaiDayKey(nowMs).slice(0, 7);
}

function shanghaiPrevDayKey(nowMs = Date.now()): string {
  return shanghaiDayKey(nowMs - 86400 * 1000);
}

function shanghaiWeekKey(nowMs = Date.now()): string {
  const shifted = new Date(nowMs + 8 * 3600 * 1000);
  const d = new Date(Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function slotsForLevel(level: number): number {
  if (level >= 7) return 3;
  if (level >= 3) return 2;
  return 1;
}

function chipScale(level: number): number {
  return 1 + (Math.max(1, Math.min(5, level)) - 1) * 0.3;
}

function techNextCost(baseCost: number, costMult: number, level: number, maxLevel: number): number | null {
  if (level >= maxLevel) return null;
  return Math.round(baseCost * Math.pow(costMult, level));
}

function relicNextCost(baseCost: number, costStep: number, level: number, maxLevel: number): number | null {
  if (level >= maxLevel) return null;
  return baseCost + level * costStep;
}

function getGuestId(): string {
  try {
    const cur = window.localStorage.getItem(GUEST_KEY);
    if (cur && /^[a-zA-Z0-9_-]{6,36}$/.test(cur)) return cur;
    const next = `bnk_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    window.localStorage.setItem(GUEST_KEY, next);
    return next;
  } catch {
    return "bnk_guest01";
  }
}

function makeDefaultLocal(): LocalBunkerSave {
  const floors: LocalBunkerSave["floors"] = {};
  for (const f of FLOOR_CATALOG) {
    const open = f.id === "surface" || f.id === "b1" || f.id === "b2";
    floors[f.id] = { unlocked: open, level: open ? 1 : 0, chips: f.id === "b2" ? ["copper_turbo"] : [] };
  }
  return {
    day: shanghaiDayKey(),
    weekKey: shanghaiWeekKey(),
    points: 95,
    checkin: false,
    bossPoke: false,
    kudosGive: false,
    eventsHandled: 0,
    upgradesToday: 0,
    stationKudos: { "101": 24, "102": 16, "106": 11 },
    floors,
    crew: {
      wrench_qiang: { stars: 1, shards: 0, assignedFloor: "b2" },
      tea_ju: { stars: 1, shards: 0, assignedFloor: "b1" },
    },
    chips: { copper_turbo: { count: 1, level: 1 } },
    tech: {},
    vipsMet: {},
    gacha: { tickets: 2, totalRolls: 0, pitySr: 0, pitySsr: 0 },
    vipInvites: 2,
    activeVipBuffUntil: 0,
    activeVipBuffPct: 0,
    claimedMilestones: {},
    lastCollectAt: Date.now() - 2 * 3600 * 1000,
    era: 1,
    starCores: 0,
    totalStarCoresEarned: 0,
    relics: {},
    expeditions: [],
    streak: { current: 0, best: 0, totalCheckins: 0, lastDay: "", monthlyMedals: 0 },
    season: { monthKey: shanghaiMonthKey(), xp: 0, claimedLevels: [], completedSeasons: 0 },
    stats: { lifetimePoints: 95, totalUpgrades: 0, expeditionsDone: 0, eventsTotal: 0, vipsTotal: 0 },
    claimedAchievements: [],
    vipAffinity: {},
    advisorVipId: "",
    feverUntil: 0,
    stressTestsToday: 0,
    alchemyToday: 0,
    vipGiftsToday: 0,
    wonderContribsToday: 0,
    alchemyCodex: {},
    alchemyBuffUntil: 0,
    alchemyBuffPct: 0,
    helpedTargetsToday: [],
    neighborLogs: ["液冷老工程师 顺路帮你紧固了 B2 铜阀，留下 +15 积分"],
    wonderContributed: 0,
    claimedWonderTiers: {},
  };
}

function loadLocal(): LocalBunkerSave {
  const defaults = makeDefaultLocal();
  try {
    const raw = window.localStorage.getItem(LOCAL_KEY) || window.localStorage.getItem("oh_haolema_bunker_v2");
    if (!raw) return defaults;
    const p = JSON.parse(raw) as Partial<LocalBunkerSave>;
    const today = shanghaiDayKey();
    const curMonth = shanghaiMonthKey();
    const same = p.day === today;
    const era = Math.max(1, Math.trunc(Number(p.era || 1)));
    const floors = { ...defaults.floors };
    for (const f of FLOOR_CATALOG) {
      if (p.floors?.[f.id]) {
        const cap = floorMaxLevelForEra(f.maxLevel, era);
        floors[f.id] = {
          unlocked: Boolean(p.floors[f.id].unlocked),
          level: p.floors[f.id].unlocked ? Math.max(1, Math.min(cap, Number(p.floors[f.id].level) || 1)) : 0,
          chips: Array.isArray(p.floors[f.id].chips) ? p.floors[f.id].chips.slice(0, 3) : [],
        };
      }
    }
    const rawSeason = p.season ?? defaults.season;
    const sameMonth = rawSeason.monthKey === curMonth;
    return {
      ...defaults,
      ...p,
      day: today,
      weekKey: shanghaiWeekKey(),
      era,
      checkin: same ? Boolean(p.checkin) : false,
      bossPoke: same ? Boolean(p.bossPoke) : false,
      kudosGive: same ? Boolean(p.kudosGive) : false,
      eventsHandled: same ? Number(p.eventsHandled || 0) : 0,
      upgradesToday: same ? Number(p.upgradesToday || 0) : 0,
      floors,
      crew: p.crew ?? defaults.crew,
      chips: p.chips ?? defaults.chips,
      tech: p.tech ?? {},
      relics: p.relics ?? {},
      expeditions: Array.isArray(p.expeditions) ? p.expeditions.slice(0, 4) : [],
      vipsMet: p.vipsMet ?? {},
      gacha: { ...defaults.gacha, ...(p.gacha ?? {}) },
      claimedMilestones: p.claimedMilestones ?? {},
      stationKudos: { ...defaults.stationKudos, ...(p.stationKudos ?? {}) },
      streak: { ...defaults.streak, ...(p.streak ?? {}) },
      season: {
        monthKey: curMonth,
        xp: sameMonth ? Number(rawSeason.xp || 0) : 0,
        claimedLevels: sameMonth && Array.isArray(rawSeason.claimedLevels) ? rawSeason.claimedLevels : [],
        completedSeasons:
          Number(rawSeason.completedSeasons || 0) +
          (!sameMonth && Number(rawSeason.xp || 0) >= SEASON_MAX_LEVEL * SEASON_XP_PER_LEVEL ? 1 : 0),
      },
      stats: { ...defaults.stats, ...(p.stats ?? {}) },
      claimedAchievements: Array.isArray(p.claimedAchievements) ? p.claimedAchievements : [],
      vipAffinity: p.vipAffinity ?? {},
      advisorVipId: typeof p.advisorVipId === "string" ? p.advisorVipId : "",
      feverUntil: Number(p.feverUntil || 0),
      stressTestsToday: same ? Number(p.stressTestsToday || 0) : 0,
      alchemyToday: same ? Number(p.alchemyToday || 0) : 0,
      vipGiftsToday: same ? Number(p.vipGiftsToday || 0) : 0,
      wonderContribsToday: same ? Number(p.wonderContribsToday || 0) : 0,
      alchemyCodex: p.alchemyCodex ?? {},
      alchemyBuffUntil: Number(p.alchemyBuffUntil || 0),
      alchemyBuffPct: Number(p.alchemyBuffPct || 0),
      helpedTargetsToday: same && Array.isArray(p.helpedTargetsToday) ? p.helpedTargetsToday : [],
      neighborLogs: Array.isArray(p.neighborLogs) ? p.neighborLogs.slice(0, 8) : defaults.neighborLogs,
      wonderContributed: p.weekKey === shanghaiWeekKey() ? Number(p.wonderContributed || 0) : 0,
      claimedWonderTiers: p.claimedWonderTiers ?? {},
    };
  } catch {
    return defaults;
  }
}

function saveLocal(data: LocalBunkerSave): void {
  try {
    window.localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
  } catch {
    // ignore quota
  }
}

let syncedHostToken = "";
if (typeof window !== "undefined") {
  window.addEventListener("message", (event) => {
    if (event.origin !== window.location.origin) return;
    const payload = event.data as { type?: string; token?: string } | null;
    if (payload?.type === "ohlao:auth-sync" && typeof payload.token === "string") {
      syncedHostToken = payload.token.trim();
    }
  });
}

function readRuntime(): { apiBase: string; forceDemo: boolean; token: string; brand: BrandRuntimeConfig } {
  const url = new URL(window.location.href);
  const w = window as unknown as { OH_HAOLEMA_RUNTIME?: RuntimeConf; __OH_HAOLEMA_CONFIG__?: RuntimeConf };
  const rt = (w.OH_HAOLEMA_RUNTIME ?? w.__OH_HAOLEMA_CONFIG__ ?? {}) as RuntimeConf;
  const apiBase = String(url.searchParams.get("api") ?? rt.apiBase ?? "").trim().replace(/\/+$/, "");
  const forceDemo = url.searchParams.get("demo") === "1";
  const token = String(url.searchParams.get("token") ?? (syncedHostToken || window.localStorage.getItem("auth_token") || "")).trim();
  const brand: BrandRuntimeConfig = {
    emblem: String(rt.brand?.emblem || "OH!").trim().slice(0, 6) || "OH!",
    title: String(rt.brand?.title || "薅乐马算力地堡").trim().slice(0, 24) || "薅乐马算力地堡",
    pointsLabel: String(rt.brand?.pointsLabel || "积分").trim().slice(0, 8) || "积分",
  };
  return { apiBase, forceDemo, token, brand };
}

export class BunkerGatewayClient {
  private readonly guestId = getGuestId();
  private local = loadLocal();
  private capabilities: GatewayCapabilities = {
    contractVersion: "v1",
    mode: "demo",
    live: false,
    apiBase: "",
    features: { ranking: false, currentUser: false, points: false, engagement: true, bunker: true, lottery: false },
  };
  private supportsServerBunker = false;
  private useUnifiedPrefix = true;

  getCapabilities(): GatewayCapabilities {
    return this.capabilities;
  }

  getBrandConfig(): BrandRuntimeConfig {
    return readRuntime().brand;
  }

  private headers(json = false): HeadersInit {
    const rt = readRuntime();
    const h: Record<string, string> = { Accept: "application/json", "X-Game-Guest": this.guestId };
    if (json) h["Content-Type"] = "application/json";
    if (rt.token) h.Authorization = /^Bearer\s+/i.test(rt.token) ? rt.token : `Bearer ${rt.token}`;
    return h;
  }

  private url(path: string): string {
    return `${readRuntime().apiBase}${path}`;
  }

  private addLocalPoints(delta: number): void {
    const add = Math.max(0, Math.round(delta));
    if (add <= 0) return;
    this.local.points += add;
    this.local.stats.lifetimePoints += add;
  }

  private addLocalSeasonXp(xp: number): void {
    const mult = this.local.advisorVipId === "kmei" ? 1.2 : 1.0;
    const add = Math.max(0, Math.round(xp * mult));
    if (add <= 0) return;
    this.local.season.xp = Math.min(SEASON_MAX_LEVEL * SEASON_XP_PER_LEVEL, this.local.season.xp + add);
  }

  async discover(): Promise<GatewayCapabilities> {
    const rt = readRuntime();
    if (rt.forceDemo) {
      this.supportsServerBunker = false;
      this.capabilities = { contractVersion: "v1", mode: "demo", live: false, apiBase: rt.apiBase, features: { ranking: false, currentUser: false, points: false, engagement: true, bunker: true, lottery: false } };
      return this.capabilities;
    }

    try {
      const res = await fetch(this.url("/api/v1/game/capabilities"), { credentials: "include", headers: this.headers(), signal: AbortSignal.timeout(2000) });
      if (res.ok) {
        const body = await res.json();
        const d = body?.data;
        if (d) {
          this.useUnifiedPrefix = true;
          this.supportsServerBunker = Boolean(d.features?.bunker);
          const mode: GatewayMode = d.configured ? (d.source === "sub2api" ? "sub2api" : "newapi") : "demo";
          this.capabilities = {
            contractVersion: String(d.contractVersion || "v1"),
            mode,
            live: Boolean(d.configured),
            apiBase: rt.apiBase,
            features: { ranking: Boolean(d.features?.ranking), currentUser: Boolean(d.features?.currentUser), points: Boolean(d.features?.points), engagement: true, bunker: true, lottery: Boolean(d.features?.lottery) },
          };
          return this.capabilities;
        }
      }
    } catch {
      // probe embedded
    }

    try {
      const res = await fetch(this.url("/api/v1/game/ranking?period=week&limit=10"), { credentials: "include", headers: this.headers(), signal: AbortSignal.timeout(2000) });
      if (res.ok) {
        const body = await res.json();
        if (body?.success && body?.data) {
          this.useUnifiedPrefix = true;
          this.supportsServerBunker = false;
          this.capabilities = { contractVersion: "v1", mode: "sub2api-embedded", live: true, apiBase: rt.apiBase, features: { ranking: true, currentUser: true, points: true, engagement: true, bunker: true, lottery: true } };
          return this.capabilities;
        }
      }
    } catch {
      // demo fallback
    }

    this.supportsServerBunker = false;
    this.capabilities = { contractVersion: "v1", mode: "demo", live: false, apiBase: rt.apiBase, features: { ranking: false, currentUser: false, points: false, engagement: true, bunker: true, lottery: false } };
    return this.capabilities;
  }

  async fetchRanking(period: RankingPeriod): Promise<BunkerRankingSnapshot> {
    if (!this.capabilities.live) return this.demoRanking(period);
    const ep = this.useUnifiedPrefix ? `/api/v1/game/ranking?period=${encodeURIComponent(period)}&limit=10` : `/api/ranking?period=${encodeURIComponent(period)}&limit=10`;
    try {
      const res = await fetch(this.url(ep), { credentials: "include", headers: this.headers(), signal: AbortSignal.timeout(5000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      const data = payload?.data ?? {};
      const currentUid = data.current_user?.user_id;
      const personalTokens = Math.max(0, Number(data.current_user?.tokens) || 0);
      const users = Array.isArray(data.users) ? data.users : [];
      const players: BunkerPlayer[] = users.slice(0, 10).map((row: Record<string, unknown>, idx: number) => {
        const rank = Math.max(1, Math.trunc(Number(row.rank) || idx + 1));
        const name = String(row.name || `堡主 #${rank}`);
        return {
          rank,
          userId: (row.user_id as number | string | undefined) ?? idx + 1,
          name,
          tokens: Math.max(0, Number(row.tokens) || 0),
          requests: Math.max(0, Math.trunc(Number(row.requests) || 0)),
          title: dailyTitle({ rank, userId: row.user_id as string | number | undefined, name, mode: "working" }),
          self: currentUid !== undefined && String(row.user_id ?? "") === String(currentUid),
        };
      });
      const selfTokens = personalTokens || players.find((p) => p.self)?.tokens || 0;
      const rawTopModel = String(data.current_user?.top_model || data.station_top_model || "").trim();
      const mappedFav = mapModelToSquadVip(rawTopModel);
      const favoriteVipId = String(
        data.current_user?.favorite_vip_id || data.station_favorite_vip_id || mappedFav?.vipId || "",
      ).trim();
      const favoriteModelFamily = String(
        data.current_user?.favorite_model_family || data.station_favorite_family || mappedFav?.familyLabel || "",
      ).trim();
      return {
        period,
        source: this.capabilities.mode,
        live: true,
        totalTokens: Math.max(0, Number(data.total_tokens) || 0),
        personalTokens: selfTokens,
        personalTopModel: rawTopModel,
        favoriteVipId,
        favoriteModelFamily,
        activeUsers: Math.max(0, Math.min(10, Math.round(Number(data.active_top_users) || players.length))),
        top10ThresholdTokens: Math.max(0, Number(data.top10_threshold_tokens) || 0),
        generatedAt: String(data.generated_at || new Date().toISOString()),
        players,
      };
    } catch {
      return this.demoRanking(period);
    }
  }

  private demoRanking(period: RankingPeriod): BunkerRankingSnapshot {
    const scale = period === "today" ? 0.18 : period === "month" ? 3.8 : 1;
    const players: BunkerPlayer[] = DEMO_USERS.map((u, idx) => ({
      rank: idx + 1,
      userId: u.userId,
      name: u.name,
      tokens: Math.round(u.tokens * scale),
      requests: Math.max(1, Math.round(u.requests * scale)),
      title: dailyTitle({ rank: idx + 1, userId: u.userId, name: u.name, mode: "working" }),
      self: Boolean(u.self),
    }));
    return {
      period,
      source: "demo",
      live: false,
      totalTokens: players.reduce((s, p) => s + p.tokens, 0),
      personalTokens: players.find((p) => p.self)?.tokens ?? 2_496_500,
      personalTopModel: "claude-sonnet-4",
      favoriteVipId: "cmei",
      favoriteModelFamily: "Claude",
      activeUsers: players.length,
      top10ThresholdTokens: players[players.length - 1]?.tokens ?? 0,
      generatedAt: new Date().toISOString(),
      players,
    };
  }

  private buildLocalAppData(): BunkerAppData {
    const nowMs = Date.now();
    const weekKey = this.local.weekKey;
    const era = this.local.era;

    const tech = TECH_CATALOG.map((def) => {
      const level = this.local.tech[def.id] || 0;
      let currentEffect = "未研发";
      if (level > 0) {
        if (def.id === "drilling") currentEffect = `建造成本 -${level * 3}%`;
        else if (def.id === "battery") currentEffect = `离线蓄能 +${(level * 1.5).toFixed(1)}h`;
        else if (def.id === "compound") currentEffect = `全堡产出 +${level * 8}%`;
        else if (def.id === "elevator") currentEffect = `岗位共鸣 +${level * 5}%`;
        else if (def.id === "vip_magnet") currentEffect = `天团奖励 +${level * 10}%`;
        else if (def.id === "gacha_luck") currentEffect = `高阶掉率 +${(level * 1.2).toFixed(1)}%`;
      }
      return { ...def, level, nextCost: techNextCost(def.baseCost, def.costMult, level, def.maxLevel), currentEffect };
    });

    const relics = RELIC_CATALOG.map((def) => {
      const level = this.local.relics[def.id] || 0;
      let currentEffect = "未激活";
      if (level > 0) {
        if (def.id === "relic_drill") currentEffect = `飞升初始 +${level * 120} 积分，造价 -${level * 2}%`;
        else if (def.id === "relic_crit") currentEffect = `2x 暴击概率 ${Math.min(100, level * 5)}%`;
        else if (def.id === "relic_battery") currentEffect = `离线蓄能 +${(level * 2.4).toFixed(1)}h`;
        else if (def.id === "relic_expedition") currentEffect = `耗时 -${(level * 2.5).toFixed(1)}%，奖励 +${level * 10}%`;
        else if (def.id === "relic_troupe") currentEffect = `天团收益 +${level * 12}%`;
        else if (def.id === "relic_singularity") currentEffect = `全堡永久产速 +${level * 18}%`;
      }
      return { ...def, level, nextCost: relicNextCost(def.baseCost, def.costStep, level, def.maxLevel), currentEffect };
    });

    const relicDrillLv = this.local.relics.relic_drill || 0;
    const relicCritLv = this.local.relics.relic_crit || 0;
    const relicBatteryLv = this.local.relics.relic_battery || 0;
    const relicExpLv = this.local.relics.relic_expedition || 0;
    const relicSingularityLv = this.local.relics.relic_singularity || 0;
    const advisorId = AI_SQUAD_CATALOG.some((v) => v.id === this.local.advisorVipId) ? this.local.advisorVipId : "";
    const chipEffectMult = advisorId === "kmei" ? 1.25 : 1.0;

    const drillingDiscount = Math.min(0.65, (this.local.tech.drilling || 0) * 0.03 + relicDrillLv * 0.02 + (advisorId === "cmei" ? 0.08 : 0));
    const techOfflineHours = (this.local.tech.battery || 0) * 1.5 + relicBatteryLv * 2.4 + (advisorId === "dafeiyu" ? 8 : 0);
    const techCompoundPct = (this.local.tech.compound || 0) * 8;
    const techResonancePct = (this.local.tech.elevator || 0) * 5;
    let critChancePct = Math.min(100, relicCritLv * 5);

    const equippedMap = new Map<string, Array<{ floorId: UndergroundFloorId; slotIndex: number }>>();
    const equippedSets: Record<ChipSetId, Set<string>> = { cryo: new Set(), slacker: new Set(), singularity: new Set() };
    let globalChipPct = 0;
    let offlineHoursBonus = 0;
    let overclockChipBonus = advisorId === "gmei" ? 0.25 : 0;
    let globalCrewResonanceBonus = techResonancePct;

    for (const f of FLOOR_CATALOG) {
      if (f.id === "surface") continue;
      const fs = this.local.floors[f.id];
      if (!fs?.unlocked) continue;
      const active = (fs.chips || []).slice(0, slotsForLevel(fs.level));
      active.forEach((cid, slotIndex) => {
        const cdef = CHIP_CATALOG.find((c) => c.id === cid);
        const rec = this.local.chips[cid];
        if (!cdef || !rec || rec.count <= 0) return;
        const sc = chipScale(rec.level) * chipEffectMult;
        globalChipPct += Math.round(cdef.globalPct * sc);
        offlineHoursBonus += cdef.offlineHoursBonus;
        overclockChipBonus += Number((cdef.overclockBonus * sc).toFixed(2));
        globalCrewResonanceBonus += Math.round(cdef.crewResonancePct * sc);
        equippedSets[cdef.setId].add(cid);
        const arr = equippedMap.get(cid) || [];
        arr.push({ floorId: f.id as UndergroundFloorId, slotIndex });
        equippedMap.set(cid, arr);
      });
    }

    const chipSets = CHIP_SET_DEFS.map((s) => {
      const count = equippedSets[s.id].size;
      const t2 = count >= 2;
      const t4 = count >= 4;
      if (s.id === "cryo") {
        if (t2) { critChancePct = Math.min(100, critChancePct + 15); globalChipPct += 12; }
        if (t4) { critChancePct = Math.min(100, critChancePct + 15); globalChipPct += 16; }
      } else if (s.id === "slacker") {
        if (t2) { offlineHoursBonus += 6; globalChipPct += 12; }
        if (t4) { offlineHoursBonus += 8; }
      } else if (s.id === "singularity") {
        if (t2) { globalCrewResonanceBonus += 20; globalChipPct += 15; }
        if (t4) { globalCrewResonanceBonus += 20; globalChipPct += 25; }
      }
      return {
        id: s.id,
        name: s.name,
        equippedCount: count,
        tier2Active: t2,
        tier4Active: t4,
        bonusSummary: t4 ? s.tier4Desc : s.tier2Desc,
      };
    });

    const busyCrew = new Set(this.local.expeditions.map((e) => e.crewId));
    const crew = CREW_CATALOG.map((def) => {
      const rec = this.local.crew[def.id];
      const owned = Boolean(rec);
      const stars = owned ? Math.max(1, Math.min(5, rec.stars)) : 0;
      const assignedFloor: UndergroundFloorId | "" = owned && rec.assignedFloor && this.local.floors[rec.assignedFloor]?.unlocked ? rec.assignedFloor : "";
      const resonating = Boolean(assignedFloor && (assignedFloor === def.specialtyFloor || def.id === "star_admiral"));
      const starMult = owned ? 1 + (stars - 1) * 0.25 : 0;
      const resMult = resonating ? 1 + globalCrewResonanceBonus / 100 : 0.55;
      const powerPct = owned ? Math.round(def.specialtyBonus * starMult * resMult) : def.specialtyBonus;
      return {
        ...def,
        owned,
        stars,
        shards: owned ? rec.shards : 0,
        nextStarShards: owned && stars < 5 ? STAR_SHARDS[stars] : null,
        assignedFloor,
        resonating,
        powerPct,
        onExpedition: busyCrew.has(def.id),
      };
    });

    const chips = CHIP_CATALOG.map((def) => {
      const rec = this.local.chips[def.id];
      const owned = Boolean(rec && rec.count > 0);
      const level = owned ? Math.max(1, Math.min(5, rec.level)) : 1;
      return {
        ...def,
        owned,
        count: owned ? rec.count : 0,
        level,
        maxLevel: 5,
        upgradeCost: owned && level < 5 ? CHIP_UPGRADE_COSTS[level] : null,
        equippedOn: equippedMap.get(def.id) || [],
      };
    });

    const vips = AI_SQUAD_CATALOG.map((def) => {
      const metCount = Number(this.local.vipsMet[def.id] || 0);
      const affinityXp = Number(this.local.vipAffinity[def.id] || 0) + metCount * 10;
      const prog = affinityProgressForXp(affinityXp);
      return {
        ...def,
        metCount,
        met: metCount > 0 || affinityXp > 0,
        affinityXp,
        affinityLevel: prog.level,
        nextAffinityXp: prog.nextXp,
        canSignAdvisor: prog.level >= 3,
        isAdvisor: advisorId === def.id,
      };
    });

    const floorSynergyPct: Record<string, number> = {};
    const synergies = CREW_SYNERGY_DEFS.map((syn) => {
      const c1 = crew.find((c) => c.id === syn.crewIds[0]);
      const c2 = crew.find((c) => c.id === syn.crewIds[1]);
      const sameFloor = Boolean(c1?.owned && c2?.owned && c1.assignedFloor && c1.assignedFloor === c2.assignedFloor);
      const activeFloor: UndergroundFloorId | "" = sameFloor ? (c1!.assignedFloor as UndergroundFloorId) : "";
      if (sameFloor) floorSynergyPct[activeFloor] = (floorSynergyPct[activeFloor] || 0) + syn.bonusPct;
      return {
        id: syn.id,
        name: syn.name,
        crewIds: syn.crewIds,
        crewNames: [c1?.name || syn.crewIds[0], c2?.name || syn.crewIds[1]] as [string, string],
        bonusPct: syn.bonusPct,
        desc: syn.desc,
        banter: syn.banter,
        activeFloor,
        active: sameFloor,
      };
    });

    const alchemyRecipes = ALCHEMY_RECIPES.map((r) => {
      const cnt = Number(this.local.alchemyCodex[r.id] || 0);
      return { ...r, count: cnt, discovered: cnt > 0 };
    });
    const alchemyDiscovered = alchemyRecipes.filter((r) => r.discovered).length;
    const alchemyCodexPct = alchemyDiscovered * 2;
    const activeAlchemyBuffPct = this.local.alchemyBuffUntil > nowMs ? this.local.alchemyBuffPct : 0;

    const wonderProgress = computeWonderTokenBoost(1_200_000_000) + this.local.wonderContributed;
    const claimedWonder = this.local.claimedWonderTiers[weekKey] || [];
    let wonderYieldPct = 0;
    const wonderTiers = WONDER_TIERS.map((wt) => {
      const reached = wonderProgress >= wt.target;
      const contribMet = this.local.wonderContributed >= wt.minContrib;
      if (reached) wonderYieldPct = Math.max(wonderYieldPct, wt.yieldPct);
      const claimed = claimedWonder.includes(wt.tier);
      return {
        tier: wt.tier,
        target: wt.target,
        minContrib: wt.minContrib,
        rewardSummary: wt.rewardSummary,
        reached,
        contribMet,
        claimed,
        claimable: reached && contribMet && !claimed,
      };
    });

    const crewCollected = crew.filter((c) => c.owned).length;
    const chipsCollected = chips.filter((c) => c.owned).length;
    const vipsMet = vips.filter((v) => v.met).length;
    const affinityBonusPct = vips.reduce((s, v) => s + Math.max(0, v.affinityLevel - 1) * 2, 0);
    const advisorYieldPct =
      advisorId === "gmei" ? 18 : advisorId === "hajimi" || advisorId === "cmei" || advisorId === "doubao" || advisorId === "kmei" ? 15 : advisorId === "luna-lab" ? 12 : 0;
    const nightOwlActive = isNightOwlNow(nowMs);
    const nightOwlPct = nightOwlActive ? 15 : 0;
    const feverActive = this.local.feverUntil > nowMs;
    const feverMult = feverActive ? 2.0 : 1.0;

    const achievementBonusPct = this.local.claimedAchievements.length * 2;
    const medalBonusPct = this.local.streak.monthlyMedals * 5 + this.local.season.completedSeasons * 8;
    const starCoreBonusPct = this.local.starCores * 10 + relicSingularityLv * 18;
    const permanentBonusPct =
      (crewCollected + chipsCollected + vipsMet) * 3 +
      (crewCollected === CREW_CATALOG.length ? 20 : 0) +
      (chipsCollected === CHIP_CATALOG.length ? 20 : 0) +
      (vipsMet === AI_SQUAD_CATALOG.length ? 25 : 0) +
      achievementBonusPct +
      medalBonusPct +
      starCoreBonusPct +
      alchemyCodexPct +
      affinityBonusPct;
    const activeVipBuffPct = this.local.activeVipBuffUntil > nowMs ? this.local.activeVipBuffPct : 0;

    let unlockedCount = 0;
    let unlockedUnderground = 0;
    let totalLevel = 0;
    let baseHourlyYield = 0;
    let hourlyYield = 0;
    let deepestCode = "B1";

    const floors: BunkerFloorState[] = FLOOR_CATALOG.map((def) => {
      const cur = this.local.floors[def.id] ?? { unlocked: false, level: 0, chips: [] };
      const unlocked = Boolean(cur.unlocked);
      const maxLevel = floorMaxLevelForEra(def.maxLevel, era);
      const level = unlocked ? Math.max(1, Math.min(maxLevel, cur.level || 1)) : 0;
      const crewSlots = def.id === "surface" ? 0 : unlocked ? slotsForLevel(level) : 0;
      const chipSlots = def.id === "surface" ? 0 : unlocked ? slotsForLevel(level) : 0;
      const assignedCrew = crew.filter((c) => c.assignedFloor === def.id);
      const equippedChips = unlocked && def.id !== "surface" ? (cur.chips || []).slice(0, chipSlots) : [];
      const milestoneMult = unlocked ? floorMilestoneMultiplier(level) : 1;
      const nextMilestone = unlocked ? nextFloorMilestone(level, maxLevel) : null;
      let effectiveYield = 0;
      if (unlocked) {
        unlockedCount += 1;
        if (def.id !== "surface") {
          unlockedUnderground += 1;
          deepestCode = def.code;
        }
        totalLevel += level;
        const floorBase = Math.round(level * def.yieldPerLevel * milestoneMult);
        baseHourlyYield += floorBase;
        const crewPct = assignedCrew.reduce((s, c) => s + c.powerPct, 0) + (floorSynergyPct[def.id] || 0);
        const localChipPct = equippedChips.reduce((s, cid) => {
          const cdef = CHIP_CATALOG.find((c) => c.id === cid);
          const rec = this.local.chips[cid];
          if (!cdef || !rec) return s;
          return s + Math.round(cdef.floorPct * chipScale(rec.level) * chipEffectMult);
        }, 0);
        effectiveYield = Math.max(
          floorBase,
          Math.round(
            floorBase *
              (1 +
                (crewPct +
                  localChipPct +
                  globalChipPct +
                  techCompoundPct +
                  permanentBonusPct +
                  activeVipBuffPct +
                  activeAlchemyBuffPct +
                  advisorYieldPct +
                  wonderYieldPct +
                  nightOwlPct) /
                  100) *
              feverMult,
          ),
        );
        hourlyYield += effectiveYield;
      }
      const rawNext = unlocked && level < maxLevel ? floorUpgradeCostForLevel(def, level) : null;
      const nextUpgradeCost = rawNext !== null ? Math.max(10, Math.round(rawNext * (1 - drillingDiscount))) : null;
      const discountedUnlockCost = def.unlockCost > 0 ? Math.max(10, Math.round(def.unlockCost * (1 - drillingDiscount))) : 0;
      return {
        ...def,
        maxLevel,
        unlocked,
        level,
        milestoneMult,
        nextMilestone,
        discountedUnlockCost,
        tierName: unlocked ? def.tierNames[Math.min(def.tierNames.length - 1, level - 1)] : "未开挖岩层",
        nextUpgradeCost,
        crewSlots,
        chipSlots,
        assignedCrewIds: assignedCrew.map((c) => c.id),
        equippedChipIds: equippedChips,
        effectiveYield,
      };
    });

    const starSum = crew.reduce((s, c) => s + c.stars, 0);
    const techSum = tech.reduce((s, t) => s + t.level, 0);
    const prosperity = unlockedCount * 40 + totalLevel * 35 + starSum * 25 + chipsCollected * 20 + vipsMet * 30 + techSum * 20;
    const offlineCapHours = Math.min(72, Number((8 + offlineHoursBonus + techOfflineHours).toFixed(1)));
    const elapsedH = Math.max(0, Math.min(offlineCapHours, (nowMs - this.local.lastCollectAt) / 3600000));
    const pendingCollect = Math.max(0, Math.floor(elapsedH * hourlyYield));

    const reqProsperity = 1800 + (era - 1) * 900;
    const reqUnderground = Math.min(10, 8 + Math.floor((era - 1) / 2));
    const canAscend = prosperity >= reqProsperity || unlockedUnderground >= reqUnderground;
    const ascendRewardCores = canAscend ? Math.max(3, Math.floor(prosperity / 180) + unlockedUnderground + era) : 0;
    const eraTitle = ERA_TITLES[Math.min(ERA_TITLES.length - 1, era - 1)];

    const seasonLevel = Math.min(SEASON_MAX_LEVEL, Math.floor(this.local.season.xp / SEASON_XP_PER_LEVEL));
    const seasonCurrentLevelXp = seasonLevel >= SEASON_MAX_LEVEL ? SEASON_XP_PER_LEVEL : this.local.season.xp % SEASON_XP_PER_LEVEL;
    const seasonRewards = Array.from({ length: SEASON_MAX_LEVEL }, (_, i) => {
      const lv = i + 1;
      const rw = seasonRewardForLevel(lv);
      const unlockedLv = seasonLevel >= lv;
      const claimed = this.local.season.claimedLevels.includes(lv);
      return { ...rw, unlocked: unlockedLv, claimed, claimable: unlockedLv && !claimed };
    });

    const metricMap: Record<string, number> = {
      unlockedUnderground,
      totalUpgrades: this.local.stats.totalUpgrades,
      lifetimePoints: this.local.stats.lifetimePoints,
      crewCollected,
      expeditionsDone: this.local.stats.expeditionsDone,
      chipsCollected,
      vipsMet,
      totalCheckins: this.local.streak.totalCheckins,
      era,
    };
    const achievementList = ACHIEVEMENT_DEFS.map((a) => {
      const rawProgress = Math.max(0, metricMap[a.metric] || 0);
      const completed = rawProgress >= a.target;
      const claimed = this.local.claimedAchievements.includes(a.id);
      return { ...a, progress: Math.min(a.target, rawProgress), rawProgress, completed, claimed, claimable: completed && !claimed };
    });

    const maxExpSlots = relicExpLv >= 4 ? 3 : 2;
    const expDurMult = Math.max(0.4, (1 - relicExpLv * 0.025) * (advisorId === "xiaoman" ? 0.8 : 1));
    const expRewMult = 1 + relicExpLv * 0.1 + (advisorId === "xiaoman" ? 0.2 : 0);
    const activeExp = this.local.expeditions.map((e) => {
      const m = EXPEDITION_DEFS.find((x) => x.id === e.missionId) || EXPEDITION_DEFS[0];
      const c = CREW_CATALOG.find((x) => x.id === e.crewId);
      const remainingSec = Math.max(0, Math.ceil((e.endsAt - nowMs) / 1000));
      return {
        id: e.id,
        missionId: e.missionId,
        missionName: m.name,
        crewId: e.crewId,
        crewName: c?.name || e.crewId,
        startedAt: e.startedAt,
        endsAt: e.endsAt,
        remainingSec,
        ready: remainingSec <= 0,
      };
    });

    const quests = [
      { key: "checkin", label: "每日开堡签到", description: "连签逐日递增奖励 + 1 扭蛋币 + 120 赛季经验", rewardPoints: 15, done: this.local.checkin },
      { key: "bunker_upgrade", label: "建设升级一层", description: "升级任意楼层或向下开挖（+10 积分 + 45 经验）", rewardPoints: 10, done: this.local.upgradesToday > 0 },
      { key: "boss_poke", label: "汇报牛老板", description: "点击 B1 牛老板互动满 10 次（+5 积分 + 35 经验）", rewardPoints: 5, done: this.local.bossPoke },
      { key: "kudos_give", label: "请同站喝咖啡", description: "给榜上大佬送一杯冰红茶（+5 积分 + 35 经验）", rewardPoints: 5, done: this.local.kudosGive },
    ];

    const leaderboard = [
      { rank: 1, userId: 101, name: "马力全开", deepestCode: "B9", totalLevel: 54, prosperity: 2680, era: 2 },
      { rank: 2, userId: 102, name: "深地掘进王", deepestCode: "B7", totalLevel: 38, prosperity: 1920, era: 1 },
      { rank: 3, userId: 103, name: "液冷老工程师", deepestCode: "B5", totalLevel: 26, prosperity: 1340, era: 1 },
      { rank: 4, userId: 106, name: "我的地堡", deepestCode, totalLevel, prosperity, era, self: true },
    ]
      .sort((a, b) => (b.era ?? 1) - (a.era ?? 1) || b.prosperity - a.prosperity)
      .map((r, i) => ({ ...r, rank: i + 1 }));

    return {
      day: this.local.day,
      weekKey,
      points: this.local.points,
      pointsLabel: this.capabilities.mode === "sub2api-embedded" ? "PTS" : "积分",
      quests,
      completedQuestCount: quests.filter((q) => q.done).length,
      totalQuestCount: quests.length,
      kudosGivenToday: this.local.kudosGive,
      stationKudos: { ...this.local.stationKudos },
      eventsHandledToday: this.local.eventsHandled,
      maxDailyEvents: 15,
      bunker: {
        floors,
        unlockedCount,
        totalFloors: FLOOR_CATALOG.length,
        totalLevel,
        deepestCode,
        prosperity,
        baseHourlyYield,
        hourlyYield,
        offlineCapHours,
        pendingCollect,
        vipInvites: this.local.vipInvites,
        activeVipBuffUntil: this.local.activeVipBuffUntil > nowMs ? this.local.activeVipBuffUntil : 0,
        activeVipBuffPct,
        overclockChipBonus: Number(overclockChipBonus.toFixed(2)),
        crew,
        chips,
        tech,
        vips,
        gacha: { tickets: this.local.gacha.tickets, singleCost: GACHA_SINGLE_COST, tenCost: GACHA_TEN_COST, totalRolls: this.local.gacha.totalRolls, pitySr: this.local.gacha.pitySr, pitySsr: this.local.gacha.pitySsr },
        codex: {
          crewCollected,
          crewTotal: CREW_CATALOG.length,
          chipsCollected,
          chipsTotal: CHIP_CATALOG.length,
          vipsMet,
          vipsTotal: AI_SQUAD_CATALOG.length,
          permanentBonusPct,
          achievementBonusPct,
          medalBonusPct,
          starCoreBonusPct,
        },
        claimedMilestones: this.local.claimedMilestones[weekKey] || [],
        leaderboard,
        prestige: {
          era,
          eraTitle,
          starCores: this.local.starCores,
          totalStarCoresEarned: this.local.totalStarCoresEarned,
          starCoreBonusPct,
          canAscend,
          reqProsperity,
          reqUnderground,
          ascendRewardCores,
          critChancePct,
          relics,
        },
        streak: {
          ...this.local.streak,
          nextMilestoneDay: Math.ceil((this.local.streak.totalCheckins + 1) / 30) * 30,
        },
        season: {
          monthKey: this.local.season.monthKey,
          xp: this.local.season.xp,
          level: seasonLevel,
          maxLevel: SEASON_MAX_LEVEL,
          xpPerLevel: SEASON_XP_PER_LEVEL,
          currentLevelXp: seasonCurrentLevelXp,
          completedSeasons: this.local.season.completedSeasons,
          claimableCount: seasonRewards.filter((r) => r.claimable).length,
          rewards: seasonRewards,
        },
        expeditions: {
          maxSlots: maxExpSlots,
          active: activeExp,
          readyCount: activeExp.filter((e) => e.ready).length,
          catalog: EXPEDITION_DEFS.map((m) => ({
            ...m,
            effectiveDurationSec: Math.max(60, Math.round(m.durationSec * expDurMult)),
            effectivePoints: Math.round(m.points * expRewMult),
          })),
        },
        achievements: {
          list: achievementList,
          claimedCount: this.local.claimedAchievements.length,
          totalCount: ACHIEVEMENT_DEFS.length,
          claimableCount: achievementList.filter((a) => a.claimable).length,
        },
        advisorVipId: advisorId,
        vipGiftCost: VIP_GIFT_COST,
        vipGiftsToday: this.local.vipGiftsToday,
        maxDailyVipGifts: MAX_DAILY_VIP_GIFTS,
        fever: {
          active: feverActive,
          until: feverActive ? this.local.feverUntil : 0,
          remainingSec: feverActive ? Math.max(0, Math.ceil((this.local.feverUntil - nowMs) / 1000)) : 0,
          multiplier: feverMult,
          stressTestsToday: this.local.stressTestsToday,
          maxDailyStressTests: MAX_DAILY_STRESS_TESTS,
          freeAvailable: this.local.stressTestsToday === 0,
          nextCost: this.local.stressTestsToday < MAX_DAILY_STRESS_TESTS ? STRESS_TEST_COSTS[this.local.stressTestsToday] : null,
        },
        chipSets,
        synergies,
        alchemy: {
          brewsToday: this.local.alchemyToday,
          maxDailyBrews: MAX_DAILY_ALCHEMY,
          freeAvailable: this.local.alchemyToday === 0,
          nextCost: this.local.alchemyToday < MAX_DAILY_ALCHEMY ? ALCHEMY_COSTS[this.local.alchemyToday] : ALCHEMY_COSTS[ALCHEMY_COSTS.length - 1],
          activeBuffUntil: this.local.alchemyBuffUntil > nowMs ? this.local.alchemyBuffUntil : 0,
          activeBuffPct: activeAlchemyBuffPct,
          discoveredCount: alchemyDiscovered,
          totalRecipes: ALCHEMY_RECIPES.length,
          codexBonusPct: alchemyCodexPct,
          recipes: alchemyRecipes,
        },
        wonder: {
          weekKey,
          progress: wonderProgress,
          myContributed: this.local.wonderContributed,
          contributesToday: this.local.wonderContribsToday,
          maxDailyContributes: MAX_DAILY_WONDER_CONTRIBS,
          contributeCost: WONDER_CONTRIBUTE_COST,
          globalYieldPct: wonderYieldPct,
          tiers: wonderTiers,
        },
        social: {
          helpsToday: this.local.helpedTargetsToday.length,
          maxDailyHelps: 3,
          helpedTargetsToday: this.local.helpedTargetsToday,
          recentLogs: this.local.neighborLogs,
        },
        nightOwlActive,
      },
    };
  }

  private mapServerView(d: Record<string, unknown>): BunkerAppData {
    const fallback = this.buildLocalAppData();
    const rawB = (d.bunker ?? {}) as Partial<BunkerAppData["bunker"]>;
    const b: BunkerAppData["bunker"] = {
      ...fallback.bunker,
      ...rawB,
      prestige: rawB.prestige ?? fallback.bunker.prestige,
      streak: rawB.streak ?? fallback.bunker.streak,
      season: rawB.season ?? fallback.bunker.season,
      expeditions: rawB.expeditions ?? fallback.bunker.expeditions,
      achievements: rawB.achievements ?? fallback.bunker.achievements,
      fever: rawB.fever ?? fallback.bunker.fever,
      chipSets: rawB.chipSets ?? fallback.bunker.chipSets,
      synergies: rawB.synergies ?? fallback.bunker.synergies,
      alchemy: rawB.alchemy ?? fallback.bunker.alchemy,
      wonder: rawB.wonder ?? fallback.bunker.wonder,
      social: rawB.social ?? fallback.bunker.social,
    };
    return {
      day: String(d.day || fallback.day),
      weekKey: String(d.weekKey || fallback.weekKey),
      points: Number(d.gamePoints ?? fallback.points),
      pointsLabel: this.capabilities.mode === "sub2api-embedded" ? "PTS" : "积分",
      quests: Array.isArray(d.quests) ? (d.quests as BunkerAppData["quests"]) : fallback.quests,
      completedQuestCount: Number(d.completedQuestCount ?? fallback.completedQuestCount),
      totalQuestCount: Number(d.totalQuestCount ?? fallback.totalQuestCount),
      kudosGivenToday: Boolean(d.kudosGivenToday),
      stationKudos: (d.stationKudos as Record<string, number>) ?? fallback.stationKudos,
      eventsHandledToday: Number(d.eventsHandledToday ?? 0),
      maxDailyEvents: Number(d.maxDailyEvents ?? 15),
      bunker: b,
    };
  }

  private async postBunker(path: string, payload: Record<string, unknown>): Promise<{ ok: boolean; body: Record<string, unknown> }> {
    const res = await fetch(this.url(path), {
      method: "POST",
      credentials: "include",
      headers: this.headers(true),
      body: JSON.stringify(payload),
    });
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { ok: res.ok && body.success !== false, body };
  }

  async fetchBunker(stationTokens = 0): Promise<BunkerAppData> {
    if (this.supportsServerBunker) {
      try {
        const qs = stationTokens > 0 ? `?stationTokens=${Math.round(stationTokens)}` : "";
        const res = await fetch(this.url(`/api/v1/game/bunker${qs}`), { credentials: "include", headers: this.headers(), signal: AbortSignal.timeout(4000) });
        if (res.ok) {
          const body = await res.json();
          if (body?.data) return this.mapServerView(body.data);
        }
      } catch {
        // local fallback
      }
    }
    return this.buildLocalAppData();
  }

  async unlockFloor(floorId: FloorId): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/unlock", { floorId });
      if (!ok) return { ok: false, message: String(body.message || "开挖失败"), data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      return { ok: true, message: `${floorId.toUpperCase()} 开挖完成（+25 赛季经验）`, data: this.mapServerView(d.engagement as Record<string, unknown>) };
    }
    const idx = FLOOR_CATALOG.findIndex((f) => f.id === floorId);
    const def = FLOOR_CATALOG[idx];
    if (!def) return { ok: false, message: "未知楼层", data: this.buildLocalAppData() };
    if (this.local.floors[floorId]?.unlocked) return { ok: false, message: `${def.code} 已解锁`, data: this.buildLocalAppData() };
    if (idx > 0 && !this.local.floors[FLOOR_CATALOG[idx - 1].id]?.unlocked) return { ok: false, message: `请先开挖 ${FLOOR_CATALOG[idx - 1].code}`, data: this.buildLocalAppData() };
    const view = this.buildLocalAppData();
    const cost = view.bunker.floors[idx].discountedUnlockCost;
    if (this.local.points < cost) return { ok: false, message: `积分不足，需 ${cost} 积分`, data: view };
    this.local.points -= cost;
    this.local.floors[floorId] = { unlocked: true, level: 1, chips: [] };
    this.local.stats.totalUpgrades += 1;
    if (this.local.upgradesToday === 0) {
      this.addLocalPoints(10);
      this.addLocalSeasonXp(45);
    }
    this.local.upgradesToday += 1;
    this.addLocalSeasonXp(25);
    saveLocal(this.local);
    return { ok: true, message: `成功掘通 ${def.code} ${def.name}（+25 赛季经验）`, data: this.buildLocalAppData() };
  }

  async upgradeFloor(floorId: FloorId): Promise<{ ok: boolean; hitMilestone?: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/upgrade", { floorId });
      if (!ok) return { ok: false, message: String(body.message || "升级失败"), data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      const hitMilestone = Boolean(d.hitMilestone);
      return {
        ok: true,
        hitMilestone,
        message: hitMilestone ? `质变突破 Lv.${d.newLevel}（产速 x${d.milestoneMult}）` : `升至 Lv.${d.newLevel}「${d.tierName}」`,
        data: this.mapServerView(d.engagement as Record<string, unknown>),
      };
    }
    const view = this.buildLocalAppData();
    const f = view.bunker.floors.find((x) => x.id === floorId);
    if (!f || !f.unlocked || f.nextUpgradeCost === null) return { ok: false, message: "暂不可升级", data: view };
    if (this.local.points < f.nextUpgradeCost) return { ok: false, message: `积分不足，需 ${f.nextUpgradeCost} 积分`, data: view };
    this.local.points -= f.nextUpgradeCost;
    this.local.floors[floorId].level += 1;
    this.local.stats.totalUpgrades += 1;
    if (this.local.upgradesToday === 0) {
      this.addLocalPoints(10);
      this.addLocalSeasonXp(45);
    }
    this.local.upgradesToday += 1;
    this.addLocalSeasonXp(15);
    const hitMilestone = this.local.floors[floorId].level % 5 === 0;
    saveLocal(this.local);
    const next = this.buildLocalAppData();
    const nf = next.bunker.floors.find((x) => x.id === floorId)!;
    return {
      ok: true,
      hitMilestone,
      message: hitMilestone ? `${nf.code} 质变突破 Lv.${nf.level}（产速 x${nf.milestoneMult}）` : `${nf.code} 升至 Lv.${nf.level}「${nf.tierName}」`,
      data: next,
    };
  }

  async upgradeTech(techId: string): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/tech/upgrade", { techId });
      if (!ok) return { ok: false, message: String(body.message || "研发失败"), data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      return { ok: true, message: `科技升级至 Lv.${d.newLevel}`, data: this.mapServerView(d.engagement as Record<string, unknown>) };
    }
    const def = TECH_CATALOG.find((t) => t.id === techId);
    const cur = this.local.tech[techId] || 0;
    if (!def) return { ok: false, message: "未知科技", data: this.buildLocalAppData() };
    const cost = techNextCost(def.baseCost, def.costMult, cur, def.maxLevel);
    if (cost === null) return { ok: false, message: "已达满级", data: this.buildLocalAppData() };
    if (this.local.points < cost) return { ok: false, message: `积分不足，需 ${cost} 积分`, data: this.buildLocalAppData() };
    this.local.points -= cost;
    this.local.tech[techId] = cur + 1;
    this.addLocalSeasonXp(15);
    saveLocal(this.local);
    return { ok: true, message: `${def.name} 研发至 Lv.${cur + 1}`, data: this.buildLocalAppData() };
  }

  async startExpedition(missionId: string, crewId: string): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/expedition/start", { missionId, crewId });
      if (!ok) return { ok: false, message: String(body.message || "派遣失败"), data: await this.fetchBunker() };
      return { ok: true, message: "远征小队已出发，返航后即可领取战利品", data: this.mapServerView((body.data as Record<string, unknown>).engagement as Record<string, unknown>) };
    }
    const m = EXPEDITION_DEFS.find((x) => x.id === missionId);
    const c = CREW_CATALOG.find((x) => x.id === crewId);
    if (!m || !c || !this.local.crew[crewId]) return { ok: false, message: "请选择已拥有的小马", data: this.buildLocalAppData() };
    const view = this.buildLocalAppData();
    if (this.local.expeditions.length >= view.bunker.expeditions.maxSlots) return { ok: false, message: "远征槽位已满", data: view };
    if (this.local.expeditions.some((e) => e.crewId === crewId)) return { ok: false, message: `${c.name} 正在远征中`, data: view };
    const dur = view.bunker.expeditions.catalog.find((x) => x.id === missionId)?.effectiveDurationSec ?? m.durationSec;
    const now = Date.now();
    this.local.expeditions.push({ id: `exp_${now.toString(36)}`, missionId, crewId, startedAt: now, endsAt: now + dur * 1000 });
    saveLocal(this.local);
    return { ok: true, message: `${c.name} 已出发执行「${m.name}」`, data: this.buildLocalAppData() };
  }

  async claimExpedition(expeditionId: string): Promise<{ ok: boolean; greatSuccess?: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/expedition/claim", { expeditionId });
      if (!ok) return { ok: false, message: String(body.message || "尚未返航"), data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      return { ok: true, greatSuccess: Boolean(d.greatSuccess), message: String(d.report || "远征战利品已入库"), data: this.mapServerView(d.engagement as Record<string, unknown>) };
    }
    const idx = this.local.expeditions.findIndex((e) => e.id === expeditionId);
    if (idx < 0) return { ok: false, message: "未找到远征记录", data: this.buildLocalAppData() };
    const entry = this.local.expeditions[idx];
    if (entry.endsAt > Date.now()) return { ok: false, message: "远征小队仍在路上", data: this.buildLocalAppData() };
    const m = EXPEDITION_DEFS.find((x) => x.id === entry.missionId) || EXPEDITION_DEFS[0];
    const c = CREW_CATALOG.find((x) => x.id === entry.crewId);
    const crewRec = this.local.crew[entry.crewId];
    const stars = Math.max(1, crewRec?.stars || 1);
    const greatSuccess = Math.random() < Math.min(0.75, stars * 0.14);
    const rewMult = (1 + (this.local.relics.relic_expedition || 0) * 0.1) * (greatSuccess ? 1.5 : 1);
    const pts = Math.round(m.points * rewMult);
    const tickets = m.tickets + (m.tickets === 0 && Math.random() < m.ticketChance ? 1 : 0) + (greatSuccess ? 1 : 0);
    this.addLocalPoints(pts);
    this.addLocalSeasonXp(m.seasonXp);
    this.local.gacha.tickets += tickets;
    this.local.vipInvites += m.invites;
    this.local.starCores += m.starCores;
    this.local.totalStarCoresEarned += m.starCores;
    this.local.stats.expeditionsDone += 1;
    if (crewRec && Math.random() < m.shardChance) crewRec.shards += greatSuccess ? 2 : 1;
    if (m.grantChip) {
      const pool = CHIP_CATALOG.filter((x) => x.rarity === "SR" || x.rarity === "SSR");
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (!this.local.chips[pick.id]) this.local.chips[pick.id] = { count: 1, level: 1 };
      else this.local.chips[pick.id].count += 1;
    }
    this.local.expeditions.splice(idx, 1);
    saveLocal(this.local);
    return {
      ok: true,
      greatSuccess,
      message: `${greatSuccess ? "大成功 " : ""}${c?.name || "小队"}${m.flavor}，收获 +${pts} 积分`,
      data: this.buildLocalAppData(),
    };
  }

  async claimSeasonReward(level: number): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/season/claim", { level });
      if (!ok) return { ok: false, message: String(body.message || "领取失败"), data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      return { ok: true, message: `已领取 Lv.${level} 通行证奖励：${d.rewardSummary || ""}`, data: this.mapServerView(d.engagement as Record<string, unknown>) };
    }
    const curLv = Math.min(SEASON_MAX_LEVEL, Math.floor(this.local.season.xp / SEASON_XP_PER_LEVEL));
    if (curLv < level) return { ok: false, message: "尚未达成该赛季等级", data: this.buildLocalAppData() };
    if (this.local.season.claimedLevels.includes(level)) return { ok: false, message: "已领取", data: this.buildLocalAppData() };
    const rw = seasonRewardForLevel(level);
    this.local.season.claimedLevels.push(level);
    this.addLocalPoints(rw.points);
    this.local.gacha.tickets += rw.tickets;
    this.local.vipInvites += rw.invites;
    this.local.starCores += rw.starCores;
    this.local.totalStarCoresEarned += rw.starCores;
    saveLocal(this.local);
    return { ok: true, message: `已领取 Lv.${level} 通行证奖励：${rw.summary}`, data: this.buildLocalAppData() };
  }

  async claimAchievement(achievementId: string): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/achievement/claim", { achievementId });
      if (!ok) return { ok: false, message: String(body.message || "领取失败"), data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      return { ok: true, message: `成就达成：${d.rewardSummary || ""}`, data: this.mapServerView(d.engagement as Record<string, unknown>) };
    }
    const view = this.buildLocalAppData();
    const item = view.bunker.achievements.list.find((a) => a.id === achievementId);
    if (!item || !item.claimable) return { ok: false, message: "尚未达成或已领取", data: view };
    this.local.claimedAchievements.push(item.id);
    this.addLocalPoints(item.points);
    this.local.gacha.tickets += item.tickets;
    this.local.starCores += item.starCores;
    this.local.totalStarCoresEarned += item.starCores;
    this.addLocalSeasonXp(40);
    saveLocal(this.local);
    return { ok: true, message: `解锁「${item.name}」：+${item.points} 积分与永久全局 +2%`, data: this.buildLocalAppData() };
  }

  async ascendBunker(): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/ascend", {});
      if (!ok) return { ok: false, message: String(body.message || "暂未达成飞升门槛"), data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      return { ok: true, message: `成功飞升至纪元 ${d.newEra}，获得 +${d.gainCores} 枚星核`, data: this.mapServerView(d.engagement as Record<string, unknown>) };
    }
    const view = this.buildLocalAppData();
    if (!view.bunker.prestige.canAscend) return { ok: false, message: "尚未达成飞升门槛", data: view };
    const gain = view.bunker.prestige.ascendRewardCores;
    this.local.era += 1;
    this.local.starCores += gain;
    this.local.totalStarCoresEarned += gain;
    for (const f of FLOOR_CATALOG) {
      const open = f.id === "surface" || f.id === "b1" || f.id === "b2";
      const prevChips = this.local.floors[f.id]?.chips || [];
      this.local.floors[f.id] = { unlocked: open, level: open ? 1 : 0, chips: open ? prevChips.slice(0, 1) : [] };
    }
    for (const rec of Object.values(this.local.crew)) {
      if (rec.assignedFloor && !this.local.floors[rec.assignedFloor]?.unlocked) rec.assignedFloor = "";
    }
    this.local.points = 120 + (this.local.relics.relic_drill || 0) * 120;
    this.local.lastCollectAt = Date.now();
    this.addLocalSeasonXp(150);
    saveLocal(this.local);
    return { ok: true, message: `飞升至纪元 ${this.local.era}，获得 +${gain} 星核（单层等级上限 +5）`, data: this.buildLocalAppData() };
  }

  async upgradeRelic(relicId: string): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/relic/upgrade", { relicId });
      if (!ok) return { ok: false, message: String(body.message || "强化失败"), data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      return { ok: true, message: `星核圣物强化至 Lv.${d.newLevel}`, data: this.mapServerView(d.engagement as Record<string, unknown>) };
    }
    const def = RELIC_CATALOG.find((r) => r.id === relicId);
    const cur = this.local.relics[relicId] || 0;
    if (!def) return { ok: false, message: "未知圣物", data: this.buildLocalAppData() };
    const cost = relicNextCost(def.baseCost, def.costStep, cur, def.maxLevel);
    if (cost === null) return { ok: false, message: "圣物已满级", data: this.buildLocalAppData() };
    if (this.local.starCores < cost) return { ok: false, message: `星核不足，需 ${cost} 枚星核`, data: this.buildLocalAppData() };
    this.local.starCores -= cost;
    this.local.relics[relicId] = cur + 1;
    this.addLocalSeasonXp(25);
    saveLocal(this.local);
    return { ok: true, message: `${def.name} 强化至 Lv.${cur + 1}`, data: this.buildLocalAppData() };
  }

  async recruitCrew(crewId: string): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/crew/recruit", { crewId });
      if (!ok) return { ok: false, message: String(body.message || "招募失败"), data: await this.fetchBunker() };
      return { ok: true, message: "新小马已报到", data: this.mapServerView((body.data as Record<string, unknown>).engagement as Record<string, unknown>) };
    }
    const def = CREW_CATALOG.find((c) => c.id === crewId);
    if (!def || this.local.crew[crewId]) return { ok: false, message: "已在编队中", data: this.buildLocalAppData() };
    if (this.local.points < def.recruitCost) return { ok: false, message: `积分不足，需 ${def.recruitCost}`, data: this.buildLocalAppData() };
    this.local.points -= def.recruitCost;
    this.local.crew[crewId] = { stars: 1, shards: 0, assignedFloor: "" };
    this.addLocalSeasonXp(25);
    saveLocal(this.local);
    return { ok: true, message: `成功招募 ${def.name}`, data: this.buildLocalAppData() };
  }

  async assignCrew(crewId: string, floorId: UndergroundFloorId | ""): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/crew/assign", { crewId, floorId });
      if (!ok) return { ok: false, message: String(body.message || "派驻失败"), data: await this.fetchBunker() };
      return { ok: true, message: floorId ? `已派驻至 ${floorId.toUpperCase()}` : "已调回待命", data: this.mapServerView((body.data as Record<string, unknown>).engagement as Record<string, unknown>) };
    }
    const rec = this.local.crew[crewId];
    if (!rec) return { ok: false, message: "未拥有该小马", data: this.buildLocalAppData() };
    if (floorId) {
      const f = this.local.floors[floorId];
      if (!f?.unlocked) return { ok: false, message: "目标楼层未解锁", data: this.buildLocalAppData() };
      const maxSlots = slotsForLevel(f.level);
      const others = Object.entries(this.local.crew).filter(([cid, r]) => cid !== crewId && r.assignedFloor === floorId);
      if (others.length >= maxSlots) others[0][1].assignedFloor = "";
    }
    rec.assignedFloor = floorId;
    saveLocal(this.local);
    return { ok: true, message: floorId ? `已派驻至 ${floorId.toUpperCase()}` : "已调回待命", data: this.buildLocalAppData() };
  }

  async starUpCrew(crewId: string): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/crew/star", { crewId });
      if (!ok) return { ok: false, message: String(body.message || "升星失败"), data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      return { ok: true, message: `成功升至 ${d.newStars} 星`, data: this.mapServerView(d.engagement as Record<string, unknown>) };
    }
    const rec = this.local.crew[crewId];
    if (!rec || rec.stars >= 5) return { ok: false, message: "已达满星", data: this.buildLocalAppData() };
    const need = STAR_SHARDS[rec.stars];
    if (rec.shards < need) return { ok: false, message: `碎片不足，需 ${need} 片`, data: this.buildLocalAppData() };
    rec.shards -= need;
    rec.stars += 1;
    this.addLocalSeasonXp(30);
    saveLocal(this.local);
    return { ok: true, message: `成功升至 ${rec.stars} 星`, data: this.buildLocalAppData() };
  }

  async equipChip(floorId: UndergroundFloorId, slotIndex: number, chipId: string): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/chip/equip", { floorId, slotIndex, chipId });
      if (!ok) return { ok: false, message: String(body.message || "装卸失败"), data: await this.fetchBunker() };
      return { ok: true, message: chipId ? "芯片已插装生效" : "已卸下芯片", data: this.mapServerView((body.data as Record<string, unknown>).engagement as Record<string, unknown>) };
    }
    const f = this.local.floors[floorId];
    if (!f?.unlocked) return { ok: false, message: "楼层未解锁", data: this.buildLocalAppData() };
    const maxSlots = slotsForLevel(f.level);
    const chips = [...(f.chips || [])];
    while (chips.length <= slotIndex) chips.push("");
    if (!chipId) chips[slotIndex] = "";
    else {
      for (let i = 0; i < chips.length; i += 1) if (i !== slotIndex && chips[i] === chipId) chips[i] = "";
      chips[slotIndex] = chipId;
    }
    f.chips = chips.filter(Boolean).slice(0, maxSlots);
    saveLocal(this.local);
    return { ok: true, message: chipId ? "芯片已插装生效" : "已卸下芯片", data: this.buildLocalAppData() };
  }

  async upgradeChip(chipId: string): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/chip/upgrade", { chipId });
      if (!ok) return { ok: false, message: String(body.message || "强化失败"), data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      return { ok: true, message: `芯片强化至 Lv.${d.newLevel}`, data: this.mapServerView(d.engagement as Record<string, unknown>) };
    }
    const rec = this.local.chips[chipId];
    if (!rec || rec.level >= 5) return { ok: false, message: "已达满级", data: this.buildLocalAppData() };
    const cost = CHIP_UPGRADE_COSTS[rec.level];
    if (this.local.points < cost) return { ok: false, message: `积分不足，需 ${cost}`, data: this.buildLocalAppData() };
    this.local.points -= cost;
    rec.level += 1;
    this.addLocalSeasonXp(20);
    saveLocal(this.local);
    return { ok: true, message: `芯片强化至 Lv.${rec.level}`, data: this.buildLocalAppData() };
  }

  async rollGacha(count: 1 | 10): Promise<{ ok: boolean; message: string; rewards: GachaRewardItem[]; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/gacha/roll", { count });
      if (!ok) return { ok: false, message: String(body.message || "扭蛋失败"), rewards: [], data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      return { ok: true, message: count === 10 ? "十连开仓完成" : "扭蛋出仓成功", rewards: (d.rewards as GachaRewardItem[]) || [], data: this.mapServerView(d.engagement as Record<string, unknown>) };
    }
    const g = this.local.gacha;
    if (count === 1 && g.tickets >= 1) g.tickets -= 1;
    else if (count === 10 && g.tickets >= 10) g.tickets -= 10;
    else {
      const cost = count === 10 ? GACHA_TEN_COST : GACHA_SINGLE_COST;
      if (this.local.points < cost) return { ok: false, message: `积分不足，需 ${cost} 积分`, rewards: [], data: this.buildLocalAppData() };
      this.local.points -= cost;
    }
    const luck = (this.local.tech.gacha_luck || 0) * 0.012;
    const rewards: GachaRewardItem[] = [];
    for (let i = 0; i < count; i += 1) {
      g.totalRolls += 1;
      g.pitySr += 1;
      g.pitySsr += 1;
      const r = Math.random();
      let rarity: Rarity = "R";
      const ssrCap = this.local.advisorVipId === "hajimi" ? 24 : 30;
      if (g.pitySsr >= ssrCap || r < 0.08 + luck * 0.4) {
        rarity = "SSR";
        g.pitySsr = 0;
        g.pitySr = 0;
      } else if (g.pitySr >= 10 || r < 0.34 + luck) {
        rarity = "SR";
        g.pitySr = 0;
      }
      const cat = Math.random();
      if (cat < 0.44) {
        const pool = CREW_CATALOG.filter((c) => c.rarity === rarity);
        const pick = pool[Math.floor(Math.random() * pool.length)] || CREW_CATALOG[0];
        if (!this.local.crew[pick.id]) {
          this.local.crew[pick.id] = { stars: 1, shards: 0, assignedFloor: "" };
          rewards.push({ kind: "crew", id: pick.id, name: pick.name, rarity: pick.rarity, detail: `新入队 ${pick.role}`, isNew: true });
        } else {
          const add = rarity === "SSR" ? 3 : rarity === "SR" ? 2 : 1;
          this.local.crew[pick.id].shards += add;
          rewards.push({ kind: "shard", id: pick.id, name: `${pick.name} 碎片`, rarity: pick.rarity, detail: `+${add} 升星碎片` });
        }
      } else if (cat < 0.84) {
        const pool = CHIP_CATALOG.filter((c) => c.rarity === rarity);
        const pick = pool[Math.floor(Math.random() * pool.length)] || CHIP_CATALOG[0];
        const isNew = !this.local.chips[pick.id];
        if (isNew) this.local.chips[pick.id] = { count: 1, level: 1 };
        else this.local.chips[pick.id].count += 1;
        rewards.push({ kind: "chip", id: pick.id, name: pick.name, rarity: pick.rarity, detail: pick.effectLabel, isNew });
      } else {
        this.local.vipInvites += 1;
        const pts = rarity === "SSR" ? 32 : rarity === "SR" ? 18 : 10;
        this.addLocalPoints(pts);
        rewards.push({ kind: "invite", id: "vip_invite", name: "AI 天团邀请函", rarity, detail: `+1 邀请函与 +${pts} 积分` });
      }
    }
    this.addLocalSeasonXp(count * 8);
    saveLocal(this.local);
    return { ok: true, message: count === 10 ? "十连开仓完成" : "扭蛋出仓成功", rewards, data: this.buildLocalAppData() };
  }

  async greetAiVip(
    vipId: string,
    useInvite = false,
    isFavoriteModel = false,
    count = 1,
  ): Promise<{ ok: boolean; invitedCount: number; awarded: number; extra: string; name: string; data: BunkerAppData }> {
    const reqCount = useInvite ? Math.min(50, Math.max(1, Math.floor(count || 1))) : 1;
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/vip/greet", { vipId, useInvite, isFavoriteModel, count: reqCount });
      if (!ok) return { ok: false, invitedCount: 0, awarded: 0, extra: String(body.message || "接待失败"), name: "", data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      return { ok: true, invitedCount: Number(d.invitedCount || reqCount), awarded: Number(d.awardedPoints || 0), extra: String(d.extra || ""), name: String(d.name || ""), data: this.mapServerView(d.engagement as Record<string, unknown>) };
    }
    const def = AI_SQUAD_CATALOG.find((v) => v.id === vipId);
    if (!def) return { ok: false, invitedCount: 0, awarded: 0, extra: "未知访客", name: "", data: this.buildLocalAppData() };
    let actual = 1;
    if (useInvite) {
      if (this.local.vipInvites < 1) return { ok: false, invitedCount: 0, awarded: 0, extra: "VIP 邀请函不足", name: def.name, data: this.buildLocalAppData() };
      actual = Math.min(reqCount, this.local.vipInvites);
      this.local.vipInvites -= actual;
    }
    const bonusPct = (this.local.tech.vip_magnet || 0) * 10 + (this.local.relics.relic_troupe || 0) * 12;
    let pts = Math.round(def.rewardPoints * (1 + bonusPct / 100) * (isFavoriteModel ? 1.5 : 1)) * actual;
    this.addLocalPoints(pts);
    this.addLocalSeasonXp((isFavoriteModel ? 35 : 25) * actual);
    this.local.vipsMet[def.id] = (this.local.vipsMet[def.id] || 0) + actual;
    this.local.vipAffinity[def.id] = (this.local.vipAffinity[def.id] || 0) + (isFavoriteModel ? 40 : 20) * actual;
    this.local.stats.vipsTotal += actual;
    let extra = "";
    if (def.id === "cmei" || def.id === "doubao") {
      this.local.gacha.tickets += actual;
      extra = `扭蛋币 +${actual}`;
    } else if (def.id === "dafeiyu") {
      if (!useInvite) {
        this.local.vipInvites += 1;
        extra = "VIP 邀请函 +1";
      } else {
        const bonusPts = 12 * actual;
        this.addLocalPoints(bonusPts);
        pts += bonusPts;
        extra = `粮仓补给 +${bonusPts} 积分`;
      }
    } else if (def.id === "luna-lab" || def.id === "kmei") {
      const pool = CHIP_CATALOG.filter((c) => c.rarity === "R" || c.rarity === "SR");
      let lastName = "";
      for (let i = 0; i < actual; i++) {
        const pick = pool[Math.floor(Math.random() * pool.length)];
        if (!this.local.chips[pick.id]) this.local.chips[pick.id] = { count: 1, level: 1 };
        else this.local.chips[pick.id].count += 1;
        lastName = pick.name;
      }
      extra = actual === 1 ? `获赠芯片「${lastName}」` : `获赠 ${actual} 枚随机芯片`;
    } else if (def.id === "hajimi" || def.id === "gmei") {
      const pct = Math.round((def.id === "hajimi" ? 30 : 25) * (1 + (this.local.relics.relic_troupe || 0) * 0.1));
      this.local.activeVipBuffPct = pct;
      const baseMs = Math.max(Date.now(), this.local.activeVipBuffUntil || 0);
      const targetMs = Math.min(Date.now() + 12 * 60 * 60 * 1000, baseMs + actual * 10 * 60 * 1000);
      this.local.activeVipBuffUntil = targetMs;
      const remMins = Math.ceil((targetMs - Date.now()) / 60000);
      extra = `全堡产速 +${pct}%（累计 ${remMins} 分钟）`;
    }
    if (isFavoriteModel) {
      extra = extra ? `${extra}，主力模型双倍羁绊` : "主力模型共鸣 +50% 积分与双倍羁绊";
    }
    saveLocal(this.local);
    return { ok: true, invitedCount: actual, awarded: pts, extra, name: def.name, data: this.buildLocalAppData() };
  }

  async claimMilestone(tierId: string, stationTokens: number): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/milestone/claim", { tierId, stationTokens });
      if (!ok) return { ok: false, message: String(body.message || "领取失败"), data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      return { ok: true, message: `已领取空投：${d.rewardSummary || ""}`, data: this.mapServerView(d.engagement as Record<string, unknown>) };
    }
    const def = STATION_MILESTONE_DEFS.find((m) => m.id === tierId);
    const curView = this.buildLocalAppData();
    if (!def || stationTokens < def.targetTokens) return { ok: false, message: "尚未达成该里程碑", data: curView };
    if (curView.bunker.prosperity < def.minProsperity) {
      return { ok: false, message: `需地堡繁荣度达 ${def.minProsperity}（当前 ${curView.bunker.prosperity}）`, data: curView };
    }
    const wk = this.local.weekKey;
    const list = this.local.claimedMilestones[wk] || [];
    if (list.includes(def.id)) return { ok: false, message: "本周已领取", data: curView };
    list.push(def.id);
    this.local.claimedMilestones[wk] = list;
    this.addLocalPoints(def.points);
    this.local.gacha.tickets += def.tickets;
    this.local.vipInvites += def.invites;
    this.addLocalSeasonXp(45);
    saveLocal(this.local);
    return { ok: true, message: `已领取空投：${def.rewardSummary}`, data: this.buildLocalAppData() };
  }

  async collectIdle(): Promise<{ collected: number; critical?: boolean; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/collect", {});
      if (ok) {
        const d = body.data as Record<string, unknown>;
        return { collected: Number(d.collected || 0), critical: Boolean(d.critical), data: this.mapServerView(d.engagement as Record<string, unknown>) };
      }
    }
    const cur = this.buildLocalAppData();
    let collected = cur.bunker.pendingCollect;
    let critical = false;
    if (collected > 0) {
      if (this.local.advisorVipId === "dafeiyu") collected += 15;
      if (Math.random() * 100 < cur.bunker.prestige.critChancePct) {
        critical = true;
        collected *= 2;
      }
      this.addLocalPoints(collected);
      this.addLocalSeasonXp(20);
      this.local.lastCollectAt = Date.now();
      saveLocal(this.local);
    }
    return { collected, critical, data: this.buildLocalAppData() };
  }

  async triggerEvent(kind: BunkerEventKind): Promise<{ awarded: number; critical?: boolean; extraDrop?: string; label: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/event", { kind });
      if (ok) {
        const d = body.data as Record<string, unknown>;
        return {
          awarded: Number(d.awardedPoints || 0),
          critical: Boolean(d.critical),
          extraDrop: String(d.extraDrop || ""),
          label: String(d.label || EVENT_REWARDS[kind].label),
          data: this.mapServerView(d.engagement as Record<string, unknown>),
        };
      }
    }
    const spec = EVENT_REWARDS[kind];
    const cur = this.buildLocalAppData();
    let awarded = 0;
    let critical = false;
    let extraDrop = "";
    if (this.local.eventsHandled < 15) {
      this.local.eventsHandled += 1;
      awarded = Math.round((spec.points + (this.local.advisorVipId === "luna-lab" ? 3 : 0)) * (cur.bunker.fever.active ? 2 : 1));
      if (Math.random() * 100 < cur.bunker.prestige.critChancePct) {
        critical = true;
        awarded *= 2;
      }
      if (spec.ticketChance && Math.random() < spec.ticketChance) {
        this.local.gacha.tickets += 1;
        extraDrop = "扭蛋币 +1";
      } else if (spec.shardChance && Math.random() < spec.shardChance) {
        const cids = Object.keys(this.local.crew);
        const cid = cids[Math.floor(Math.random() * cids.length)];
        if (cid && this.local.crew[cid]) {
          this.local.crew[cid].shards += 1;
          extraDrop = `${CREW_CATALOG.find((c) => c.id === cid)?.name || "小马"}碎片 +1`;
        }
      }
      this.addLocalPoints(awarded);
      this.addLocalSeasonXp(8);
      this.local.stats.eventsTotal += 1;
      saveLocal(this.local);
    }
    return { awarded, critical, extraDrop, label: spec.label, data: this.buildLocalAppData() };
  }

  async checkin(): Promise<{ awarded: number; alreadyDone: boolean; streakBonusMsg?: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/engagement/checkin", {});
      if (ok) {
        const d = body.data as Record<string, unknown>;
        return {
          awarded: Number(d.awardedPoints || 0),
          alreadyDone: Boolean(d.alreadyDone),
          streakBonusMsg: String(d.streakBonusMsg || ""),
          data: this.mapServerView(d.engagement as Record<string, unknown>),
        };
      }
    }
    if (this.local.checkin) return { awarded: 0, alreadyDone: true, data: this.buildLocalAppData() };
    const today = shanghaiDayKey();
    const prev = shanghaiPrevDayKey();
    this.local.checkin = true;
    const st = this.local.streak;
    st.current = st.lastDay === prev ? st.current + 1 : 1;
    st.best = Math.max(st.best, st.current);
    st.totalCheckins += 1;
    st.lastDay = today;
    const socialMult = this.local.advisorVipId === "doubao" ? 1.5 : 1.0;
    const awarded = Math.round((15 + Math.min(30, (st.current - 1) * 3)) * socialMult);
    this.addLocalPoints(awarded);
    this.local.gacha.tickets += 1;
    this.addLocalSeasonXp(120);
    let streakBonusMsg = "";
    if (st.current % 7 === 0) {
      this.local.gacha.tickets += 2;
      this.local.vipInvites += 1;
      streakBonusMsg = `连续 ${st.current} 天额外送 2 扭蛋币与 1 邀请函`;
    }
    if (st.totalCheckins % 30 === 0) {
      st.monthlyMedals += 1;
      this.local.starCores += 2;
      this.local.totalStarCoresEarned += 2;
      streakBonusMsg = `累计 ${st.totalCheckins} 天颁授永久全勤勋章与 2 星核`;
    }
    saveLocal(this.local);
    return { awarded, alreadyDone: false, streakBonusMsg, data: this.buildLocalAppData() };
  }

  async sendKudos(targetUserId: number | string): Promise<{ awarded: number; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/engagement/kudos", { targetUserId });
      if (ok) {
        const d = body.data as Record<string, unknown>;
        return { awarded: Number(d.awardedPoints || 0), data: this.mapServerView(d.engagement as Record<string, unknown>) };
      }
    }
    let awarded = 0;
    if (!this.local.kudosGive) {
      this.local.kudosGive = true;
      const k = String(targetUserId);
      this.local.stationKudos[k] = (this.local.stationKudos[k] || 0) + 1;
      awarded = 5;
      this.addLocalPoints(awarded);
      this.addLocalSeasonXp(35);
      saveLocal(this.local);
    }
    return { awarded, data: this.buildLocalAppData() };
  }

  async claimBossEgg(hits: number): Promise<{ awarded: number; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/engagement/boss-egg", { hits });
      if (ok) {
        const d = body.data as Record<string, unknown>;
        return { awarded: Number(d.awardedPoints || 0), data: this.mapServerView(d.engagement as Record<string, unknown>) };
      }
    }
    let awarded = 0;
    if (hits >= 10 && !this.local.bossPoke) {
      this.local.bossPoke = true;
      awarded = 5;
      this.addLocalPoints(awarded);
      this.addLocalSeasonXp(35);
      saveLocal(this.local);
    }
    return { awarded, data: this.buildLocalAppData() };
  }

  async startStressTest(): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/stress-test", {});
      if (!ok) return { ok: false, message: String(body.message || "压力测试启动失败"), data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      return { ok: true, message: "全堡进入 10 分钟 2x Fever 黄金超频，紧急危机涌现！", data: this.mapServerView(d.engagement as Record<string, unknown>) };
    }
    if (this.local.stressTestsToday >= MAX_DAILY_STRESS_TESTS) {
      return { ok: false, message: `今日压力测试已达 ${MAX_DAILY_STRESS_TESTS} 次上限，明日重置`, data: this.buildLocalAppData() };
    }
    const cost = STRESS_TEST_COSTS[this.local.stressTestsToday] ?? STRESS_TEST_COSTS[STRESS_TEST_COSTS.length - 1];
    if (cost > 0 && this.local.points < cost) {
      return { ok: false, message: `积分不足，再次开启压力测试需 ${cost} 积分`, data: this.buildLocalAppData() };
    }
    if (cost > 0) this.local.points -= cost;
    this.local.stressTestsToday += 1;
    this.addLocalPoints(15);
    this.addLocalSeasonXp(25);
    this.local.feverUntil = Math.max(this.local.feverUntil, Date.now()) + 10 * 60 * 1000;
    saveLocal(this.local);
    return { ok: true, message: "全堡进入 10 分钟 2x Fever 黄金超频，紧急危机涌现！", data: this.buildLocalAppData() };
  }

  async giftAiVip(vipId: string): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/vip/gift", { vipId });
      if (!ok) return { ok: false, message: String(body.message || "投喂失败"), data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      return { ok: true, message: `送上「${d.favDrink}」，羁绊升至 Lv.${d.affinityLevel}`, data: this.mapServerView(d.engagement as Record<string, unknown>) };
    }
    const def = AI_SQUAD_CATALOG.find((v) => v.id === vipId);
    if (!def) return { ok: false, message: "未知角色", data: this.buildLocalAppData() };
    if (this.local.vipGiftsToday >= MAX_DAILY_VIP_GIFTS) {
      return { ok: false, message: `今日特调投喂已达 ${MAX_DAILY_VIP_GIFTS} 次上限`, data: this.buildLocalAppData() };
    }
    if (this.local.points < VIP_GIFT_COST) return { ok: false, message: `积分不足，特调饮品需 ${VIP_GIFT_COST} 积分`, data: this.buildLocalAppData() };
    this.local.points -= VIP_GIFT_COST;
    this.local.vipGiftsToday += 1;
    this.local.vipAffinity[def.id] = (this.local.vipAffinity[def.id] || 0) + 25;
    const lv = affinityProgressForXp(this.local.vipAffinity[def.id] + (this.local.vipsMet[def.id] || 0) * 10).level;
    this.addLocalSeasonXp(20);
    saveLocal(this.local);
    return { ok: true, message: `送上「${def.favDrink}」，${def.name} 羁绊 Lv.${lv}`, data: this.buildLocalAppData() };
  }

  async setAdvisorVip(vipId: string): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/vip/advisor", { vipId });
      if (!ok) return { ok: false, message: String(body.message || "签署失败"), data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      return {
        ok: true,
        message: d.advisorVipId ? `${d.advisorName} 已入驻 B1 担任首席顾问` : "已解除首席驻场顾问",
        data: this.mapServerView(d.engagement as Record<string, unknown>),
      };
    }
    if (!vipId) {
      this.local.advisorVipId = "";
      saveLocal(this.local);
      return { ok: true, message: "已解除首席驻场顾问", data: this.buildLocalAppData() };
    }
    const def = AI_SQUAD_CATALOG.find((v) => v.id === vipId);
    if (!def) return { ok: false, message: "未知角色", data: this.buildLocalAppData() };
    const lv = affinityProgressForXp((this.local.vipAffinity[def.id] || 0) + (this.local.vipsMet[def.id] || 0) * 10).level;
    if (lv < 3) return { ok: false, message: `需与 ${def.name} 羁绊达 Lv.3 才可签约`, data: this.buildLocalAppData() };
    this.local.advisorVipId = this.local.advisorVipId === def.id ? "" : def.id;
    saveLocal(this.local);
    return {
      ok: true,
      message: this.local.advisorVipId ? `${def.name} 已入驻 B1 担任首席顾问` : "已解除首席驻场顾问",
      data: this.buildLocalAppData(),
    };
  }

  async forgeChip(chipId: string): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/chip/forge", { chipId });
      if (!ok) return { ok: false, message: String(body.message || "重铸失败"), data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      return { ok: true, message: String(d.rewardText || "芯片重铸完成"), data: this.mapServerView(d.engagement as Record<string, unknown>) };
    }
    const cdef = CHIP_CATALOG.find((c) => c.id === chipId);
    const rec = this.local.chips[chipId];
    if (!cdef || !rec || rec.count < 3) {
      return { ok: false, message: "需至少持有 3 枚同名芯片（保留 1 枚并熔铸 2 枚）", data: this.buildLocalAppData() };
    }
    rec.count -= 2;
    let msg = "";
    if (cdef.rarity === "SSR") {
      this.local.starCores += 2;
      this.local.totalStarCoresEarned += 2;
      this.addLocalPoints(80);
      msg = "熔铸传奇芯片能量，转化为 +2 星核与 +80 积分";
    } else {
      const nextR: Rarity = cdef.rarity === "R" ? "SR" : "SSR";
      const pool = CHIP_CATALOG.filter((c) => c.rarity === nextR);
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (!this.local.chips[pick.id]) this.local.chips[pick.id] = { count: 1, level: 1 };
      else this.local.chips[pick.id].count += 1;
      msg = `重铸跃升获得 [${nextR}]「${pick.name}」`;
    }
    this.addLocalSeasonXp(25);
    saveLocal(this.local);
    return { ok: true, message: msg, data: this.buildLocalAppData() };
  }

  async brewAlchemy(params: { temp: string; context: string; batch: string }): Promise<{
    ok: boolean;
    message: string;
    isOom?: boolean;
    data: BunkerAppData;
  }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/alchemy/brew", params);
      if (!ok) return { ok: false, message: String(body.message || "开炉失败"), data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      const recipe = (d.recipe || {}) as { id?: string; name?: string; rarity?: string };
      const extra = d.extraText ? `，${d.extraText}` : "";
      return {
        ok: true,
        isOom: recipe.id === "pill_oom",
        message: `炼出 [${recipe.rarity}]「${recipe.name}」+${d.awardedPoints} 积分${extra}${d.isNew ? "（新图鉴 +2% 永久产速）" : ""}`,
        data: this.mapServerView(d.engagement as Record<string, unknown>),
      };
    }
    if (this.local.alchemyToday >= MAX_DAILY_ALCHEMY) {
      return { ok: false, message: `今日炼丹炉已达 ${MAX_DAILY_ALCHEMY} 次上限，明日再来开炉`, data: this.buildLocalAppData() };
    }
    const cost = ALCHEMY_COSTS[this.local.alchemyToday] ?? ALCHEMY_COSTS[ALCHEMY_COSTS.length - 1];
    if (cost > 0 && this.local.points < cost) {
      return { ok: false, message: `积分不足，开炉需 ${cost} 积分`, data: this.buildLocalAppData() };
    }
    if (cost > 0) this.local.points -= cost;
    this.local.alchemyToday += 1;
    const roll = Math.random();
    let recipeId = "pill_rag";
    if (roll < 0.15) recipeId = "pill_sota";
    else if (roll < 0.48) {
      recipeId = params.temp === "strict" && params.context === "2m" ? "pill_cot" : params.batch === "overclock" ? "pill_flash" : "pill_lora";
    } else {
      recipeId = params.temp === "wild" ? "pill_halluc" : params.batch === "overclock" ? "pill_oom" : "pill_repeat";
    }
    const recipe = ALCHEMY_RECIPES.find((r) => r.id === recipeId) || ALCHEMY_RECIPES[0];
    const isNew = !this.local.alchemyCodex[recipe.id];
    this.local.alchemyCodex[recipe.id] = (this.local.alchemyCodex[recipe.id] || 0) + 1;
    let pts = 22;
    let extra = "";
    if (recipe.id === "pill_sota") {
      pts = 55;
      this.local.gacha.tickets += 1;
      this.local.alchemyBuffPct = 45;
      this.local.alchemyBuffUntil = Date.now() + 30 * 60 * 1000;
      extra = "，全堡 +45% 产速（30分钟）+ 1 扭蛋币";
    } else if (recipe.id === "pill_lora") {
      pts = 30;
      const pool = CHIP_CATALOG.filter((c) => c.rarity === "R" || c.rarity === "SR");
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (!this.local.chips[pick.id]) this.local.chips[pick.id] = { count: 1, level: 1 };
      else this.local.chips[pick.id].count += 1;
      extra = `，出炉芯片「${pick.name}」`;
    } else if (recipe.id === "pill_flash") {
      pts = 28;
      this.local.alchemyBuffPct = 30;
      this.local.alchemyBuffUntil = Date.now() + 20 * 60 * 1000;
      extra = "，全堡 +30% 产速（20分钟）";
    } else if (recipe.id === "pill_cot") {
      pts = 42;
      this.addLocalSeasonXp(35);
      extra = "，+35 赛季经验";
    }
    this.addLocalPoints(pts);
    this.addLocalSeasonXp(20);
    saveLocal(this.local);
    return {
      ok: true,
      isOom: recipe.id === "pill_oom",
      message: `炼出 [${recipe.rarity}]「${recipe.name}」+${pts} 积分${extra}${isNew ? "（新图鉴 +2%）" : ""}`,
      data: this.buildLocalAppData(),
    };
  }

  private buildDemoNeighbor(targetUserId: string, targetName: string): NeighborBunkerSnapshot {
    let hash = 0;
    for (let i = 0; i < targetUserId.length; i += 1) hash = (hash * 31 + targetUserId.charCodeAt(i)) >>> 0;
    const depth = 5 + (hash % 4);
    const era = 1 + (hash % 2);
    const advisor = AI_SQUAD_CATALOG[hash % AI_SQUAD_CATALOG.length];
    const base = this.buildLocalAppData().bunker;
    const floors = base.floors.map((f, idx) => {
      if (idx <= depth) {
        const lv = idx === 0 ? 6 : Math.max(4, 12 - idx + (hash % 2));
        return { ...f, unlocked: true, level: lv, tierName: f.tierNames[Math.min(f.tierNames.length - 1, lv - 1)], effectiveYield: lv * f.yieldPerLevel * 2 };
      }
      return { ...f, unlocked: false, level: 0 };
    });
    const crew = base.crew.map((c, idx) => ({
      ...c,
      owned: idx < 6,
      stars: 2 + (idx % 3),
      assignedFloor: idx < 6 ? (`b${Math.min(depth, idx + 1)}` as UndergroundFloorId) : ("" as const),
    }));
    return {
      targetUserId,
      name: targetName || `极客堡主 ${targetUserId}`,
      era,
      eraTitle: ERA_TITLES[era - 1] || ERA_TITLES[0],
      prosperity: 1450 + (hash % 1400),
      deepestCode: `B${depth}`,
      hourlyYield: 260 + (hash % 180),
      advisorVipId: advisor.id,
      helpedToday: this.local.helpedTargetsToday.includes(targetUserId),
      helpsRemainingToday: Math.max(0, 3 - this.local.helpedTargetsToday.length),
      floors,
      crew,
      vips: base.vips,
    };
  }

  async fetchNeighborBunker(targetUserId: number | string, targetName = ""): Promise<{ ok: boolean; message: string; neighbor: NeighborBunkerSnapshot | null }> {
    const tid = String(targetUserId);
    if (this.supportsServerBunker) {
      try {
        const q = new URLSearchParams({ targetUserId: tid, targetName }).toString();
        const res = await fetch(this.url(`/api/v1/game/bunker/visit?${q}`), { credentials: "include", headers: this.headers() });
        const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
        if (!res.ok || body.success === false) {
          return { ok: false, message: String(body.message || "无法访问该地堡"), neighbor: null };
        }
        return { ok: true, message: "", neighbor: body.data as NeighborBunkerSnapshot };
      } catch {
        // fallback to demo neighbor
      }
    }
    return { ok: true, message: "", neighbor: this.buildDemoNeighbor(tid, targetName) };
  }

  async helpNeighbor(targetUserId: number | string, targetName = ""): Promise<{
    ok: boolean;
    message: string;
    neighbor: NeighborBunkerSnapshot | null;
    data: BunkerAppData;
  }> {
    const tid = String(targetUserId);
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/visit/help", { targetUserId: tid, targetName });
      if (!ok) return { ok: false, message: String(body.message || "互助失败"), neighbor: null, data: await this.fetchBunker() };
      const d = body.data as Record<string, unknown>;
      const ticketStr = d.gotTicket ? " + 1 扭蛋币" : "";
      return {
        ok: true,
        message: `互助成功，获得 +${d.awardedPoints} 积分${ticketStr}（今日余 ${d.helpsRemainingToday} 次）`,
        neighbor: d.neighbor as NeighborBunkerSnapshot,
        data: this.mapServerView(d.engagement as Record<string, unknown>),
      };
    }
    if (this.local.helpedTargetsToday.includes(tid)) {
      return { ok: false, message: "今天已经给这位邻居投喂过啦", neighbor: this.buildDemoNeighbor(tid, targetName), data: this.buildLocalAppData() };
    }
    if (this.local.helpedTargetsToday.length >= 3) {
      return { ok: false, message: "今日 3 次邻里互助已用完", neighbor: this.buildDemoNeighbor(tid, targetName), data: this.buildLocalAppData() };
    }
    this.local.helpedTargetsToday.push(tid);
    const pts = Math.round(18 * (this.local.advisorVipId === "doubao" ? 1.5 : 1.0));
    const gotTicket = Math.random() < 0.35;
    if (gotTicket) this.local.gacha.tickets += 1;
    this.addLocalPoints(pts);
    this.addLocalSeasonXp(20);
    saveLocal(this.local);
    return {
      ok: true,
      message: `互助成功，获得 +${pts} 积分${gotTicket ? " + 1 扭蛋币" : ""}（今日余 ${3 - this.local.helpedTargetsToday.length} 次）`,
      neighbor: this.buildDemoNeighbor(tid, targetName),
      data: this.buildLocalAppData(),
    };
  }

  async contributeWonder(stationTokens: number): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/wonder/contribute", { stationTokens });
      if (!ok) return { ok: false, message: String(body.message || "投料失败"), data: await this.fetchBunker(stationTokens) };
      const d = body.data as Record<string, unknown>;
      return {
        ok: true,
        message: `共建投料 +${WONDER_CONTRIBUTE_COST}，${d.shardName ? `获赠 ${d.shardName}碎片 +1 与 ` : ""}+15 赛季经验`,
        data: this.mapServerView(d.engagement as Record<string, unknown>),
      };
    }
    if (this.local.wonderContribsToday >= MAX_DAILY_WONDER_CONTRIBS) {
      return { ok: false, message: `今日奇观共建投料已达 ${MAX_DAILY_WONDER_CONTRIBS} 次上限`, data: this.buildLocalAppData() };
    }
    if (this.local.points < WONDER_CONTRIBUTE_COST) return { ok: false, message: `积分不足，共建投料需 ${WONDER_CONTRIBUTE_COST} 积分`, data: this.buildLocalAppData() };
    this.local.points -= WONDER_CONTRIBUTE_COST;
    this.local.wonderContribsToday += 1;
    this.local.wonderContributed += WONDER_CONTRIBUTE_COST;
    const cids = Object.keys(this.local.crew);
    const cid = cids[Math.floor(Math.random() * cids.length)];
    let gotShard = false;
    if (cid && Math.random() < 0.4) {
      this.local.crew[cid].shards += 1;
      gotShard = true;
    }
    this.addLocalSeasonXp(15);
    saveLocal(this.local);
    return { ok: true, message: `共建投料 +${WONDER_CONTRIBUTE_COST}，${gotShard ? "获赠小马碎片 +1 与 " : ""}+15 赛季经验`, data: this.buildLocalAppData() };
  }

  async claimWonderTier(tier: number, stationTokens: number): Promise<{ ok: boolean; message: string; data: BunkerAppData }> {
    if (this.supportsServerBunker) {
      const { ok, body } = await this.postBunker("/api/v1/game/bunker/wonder/claim", { tier, stationTokens });
      if (!ok) return { ok: false, message: String(body.message || "领取失败"), data: await this.fetchBunker(stationTokens) };
      const d = body.data as Record<string, unknown>;
      return { ok: true, message: `领取奇观宝箱：${d.rewardSummary}`, data: this.mapServerView(d.engagement as Record<string, unknown>) };
    }
    const cur = this.buildLocalAppData();
    const tState = cur.bunker.wonder.tiers.find((t) => t.tier === tier);
    const tDef = WONDER_TIERS.find((t) => t.tier === tier);
    if (!tState?.reached || !tDef) return { ok: false, message: "奇观进度尚未达成", data: cur };
    if (!tState.contribMet) return { ok: false, message: `需个人累计投料满 ${tDef.minContrib} 才可领取（当前 ${cur.bunker.wonder.myContributed}）`, data: cur };
    const wk = this.local.weekKey;
    const list = this.local.claimedWonderTiers[wk] || [];
    if (list.includes(tier)) return { ok: false, message: "已领取该阶段奇观奖励", data: cur };
    list.push(tier);
    this.local.claimedWonderTiers[wk] = list;
    this.addLocalPoints(tDef.points);
    this.local.gacha.tickets += tDef.tickets;
    this.local.starCores += tDef.starCores;
    this.local.totalStarCoresEarned += tDef.starCores;
    this.addLocalSeasonXp(55);
    saveLocal(this.local);
    return { ok: true, message: `领取奇观宝箱：${tDef.rewardSummary}`, data: this.buildLocalAppData() };
  }
}
