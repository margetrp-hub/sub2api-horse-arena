import http from "node:http";
import { fileURLToPath } from "node:url";

import {
  buildRankingSnapshot,
  getPeriodRange,
  normalizeNewApiRows,
  normalizeSub2ApiRanking,
  normalizeSub2ApiTrend,
  normalizePeriod,
} from "./normalize.mjs";
import { createLotteryService } from "./lottery.mjs";
import { createPointsLotteryService } from "./points-ledger.mjs";
import { createSitePointsService } from "./site-points.mjs";
import { createEngagementStore } from "./engagement-store.mjs";
import path from "node:path";

const DEFAULT_PORT = 8788;
const DEFAULT_TIMEOUT_MS = 10000;
const DEFAULT_CACHE_MS = 15000;

function envNumber(name, fallback, env = process.env) {
  const value = Number(env[name]);
  return Number.isFinite(value) ? value : fallback;
}

function trimTrailingSlash(value) {
  return String(value ?? "").replace(/\/+$/, "");
}

function normalizeSource(value) {
  return String(value ?? "newapi").trim().toLowerCase() === "sub2api"
    ? "sub2api"
    : "newapi";
}

export function getConfig(env = process.env) {
  return {
    host: env.HOST || "127.0.0.1",
    port: envNumber("PORT", DEFAULT_PORT, env),
    source: normalizeSource(env.USAGE_SOURCE || env.DATA_SOURCE),
    lotteryPreviewEnabled: env.LOTTERY_PREVIEW_ENABLED === "1",
    pointsBaseUrl: String(env.ERDAI_POINTS_BASE_URL || "").trim(),
    pointsReadToken: String(env.ERDAI_POINTS_READ_TOKEN || "").trim(),
    pointsSiteToken: String(env.ERDAI_POINTS_SITE_TOKEN || "").trim(),
    pointsIdentityInstance: String(env.ERDAI_POINTS_IDENTITY_INSTANCE || "").trim(),
    dataDir: String(env.GAME_DATA_DIR || "").trim(),
    baseUrl: trimTrailingSlash(env.NEWAPI_BASE_URL || ""),
    accessToken: String(env.NEWAPI_ACCESS_TOKEN || "").trim(),
    userId: String(env.NEWAPI_USER_ID || "").trim(),
    sub2ApiBaseUrl: trimTrailingSlash(env.SUB2API_BASE_URL || ""),
    sub2ApiAdminApiKey: String(env.SUB2API_ADMIN_API_KEY || "").trim(),
    sub2ApiAccessToken: String(
      env.SUB2API_ACCESS_TOKEN || env.SUB2API_JWT || "",
    ).trim(),
    sub2ApiRankingPath:
      env.SUB2API_RANKING_PATH || "/api/v1/admin/dashboard/users-ranking",
    sub2ApiTrendPath:
      env.SUB2API_TREND_PATH || "/api/v1/admin/dashboard/users-trend",
    sub2ApiModelsPath:
      env.SUB2API_MODELS_PATH || "/api/v1/admin/dashboard/models",
    sub2ApiLimit: Math.max(
      12,
      Math.min(50, envNumber("SUB2API_QUERY_LIMIT", 50, env)),
    ),
    sub2ApiTimezone: env.SUB2API_TIMEZONE || "Asia/Shanghai",
    timeoutMs: envNumber("NEWAPI_TIMEOUT_MS", DEFAULT_TIMEOUT_MS, env),
    cacheMs: envNumber("RANKING_CACHE_MS", DEFAULT_CACHE_MS, env),
    timezoneOffsetMinutes: envNumber(
      "RANKING_TIMEZONE_OFFSET_MINUTES",
      480,
      env,
    ),
    corsOrigins: String(
      env.CORS_ORIGINS || "http://127.0.0.1:5173,http://localhost:5173"
    )
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
  };
}

function isConfigured(config) {
  if (config.source === "sub2api") {
    return Boolean(config.sub2ApiBaseUrl && (config.sub2ApiAdminApiKey || config.sub2ApiAccessToken));
  }
  return Boolean(config.baseUrl && config.accessToken && /^\d+$/.test(config.userId));
}

function jsonResponse(res, status, body, headers = {}) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers,
  });
  res.end(payload);
}

function applyCors(req, res, config) {
  const origin = req.headers.origin;
  if (!origin) return;
  if (config.corsOrigins.includes("*") || config.corsOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Accept,Authorization,Content-Type,Idempotency-Key,X-Lottery-Preview,X-Game-Guest,New-Api-User",
    );
  }
}

function authHeader(accessToken) {
  return /^Bearer\s+/i.test(accessToken)
    ? accessToken
    : `Bearer ${accessToken}`;
}

function authHeaders(config, source) {
  if (source === "sub2api") {
    if (config.sub2ApiAdminApiKey) {
      return { "x-api-key": config.sub2ApiAdminApiKey };
    }
    return { Authorization: authHeader(config.sub2ApiAccessToken) };
  }
  return {
    Authorization: authHeader(config.accessToken),
    "New-Api-User": config.userId,
  };
}

async function requestJson(url, headers, timeoutMs) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "error",
      headers: { Accept: "application/json", ...headers },
      signal: controller.signal,
    });
    const text = await response.text();
    let payload;
    try {
      payload = JSON.parse(text);
    } catch {
      throw new Error(`upstream returned non-JSON (${response.status})`);
    }
    if (!response.ok) {
      throw Object.assign(new Error(`upstream request failed (${response.status})`), { status: response.status });
    }
    return payload;
  } finally {
    clearTimeout(timeout);
  }
}

async function readJsonBody(req, maxBytes = 32 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw Object.assign(new Error("request body too large"), { code: "payload_too_large", status: 413 });
    chunks.push(chunk);
  }
  if (size === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw Object.assign(new Error("request body must be valid JSON"), { code: "invalid_json", status: 400 });
  }
}

export async function fetchCurrentSub2ApiUser(config, authorization) {
  const bearer = String(authorization ?? "").trim();
  if (config.source !== "sub2api" || !/^Bearer\s+\S+$/i.test(bearer)) return null;

  const payload = await requestJson(
    new URL(`${config.sub2ApiBaseUrl}/api/v1/auth/me`),
    { Authorization: bearer },
    config.timeoutMs,
  );
  const data = payload?.code === 0 || payload?.success === true ? payload.data : null;
  const id = Number(data?.id);
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  return {
    id,
    name: String(data?.email ?? data?.username ?? data?.name ?? "").trim(),
  };
}

export async function fetchCurrentNewApiUser(
  config,
  authorization,
  cookie,
  newApiUser,
) {
  if (config.source !== "newapi") return null;
  const userId = String(newApiUser ?? "").trim();
  if (userId && !/^[1-9]\d*$/.test(userId)) return null;

  const headers = userId ? { "New-Api-User": userId } : {};
  const browserCookie = String(cookie ?? "").trim();
  if (browserCookie) headers.Cookie = browserCookie;
  const browserAuthorization = String(authorization ?? "").trim();
  if (browserAuthorization) headers.Authorization = browserAuthorization;
  if (!browserCookie && !/^Bearer\s+\S+$/i.test(browserAuthorization)) return null;

  const payload = await requestJson(
    new URL(`${config.baseUrl}/api/user/self`),
    headers,
    config.timeoutMs,
  );
  const data = payload?.success === true || payload?.code === 0
    ? payload.data
    : null;
  const id = Number(data?.id ?? data?.user_id ?? data?.user?.id);
  if (!Number.isSafeInteger(id) || id <= 0 || (userId && String(id) !== userId)) return null;
  return {
    id,
    name: String(
      data?.email ?? data?.username ?? data?.display_name ?? data?.name ?? "",
    ).trim(),
  };
}

export async function resolveCurrentUser(
  config,
  authorization,
  cookie,
  newApiUser,
) {
  return config.source === "sub2api"
    ? fetchCurrentSub2ApiUser(config, authorization)
    : fetchCurrentNewApiUser(config, authorization, cookie, newApiUser);
}

async function fetchNewApiData(config, range) {
  if (!isConfigured(config)) {
    throw new Error("NewAPI adapter is not configured");
  }

  const url = new URL(`${config.baseUrl}/api/data/users`);
  url.searchParams.set("start_timestamp", String(range.start));
  url.searchParams.set("end_timestamp", String(range.end));

  const payload = await requestJson(url, authHeaders(config, "newapi"), config.timeoutMs);
  const rows = normalizeNewApiRows(payload);
  return { rows, historyRows: rows };
}

function dateInTimezone(timestamp, timezoneOffsetMinutes) {
  return new Date(
    timestamp * 1000 + timezoneOffsetMinutes * 60 * 1000,
  )
    .toISOString()
    .slice(0, 10);
}

function sub2ApiRangeParams(url, range, config) {
  url.searchParams.set(
    "start_date",
    dateInTimezone(range.start, config.timezoneOffsetMinutes),
  );
  url.searchParams.set(
    "end_date",
    dateInTimezone(Math.max(range.start, range.end - 1), config.timezoneOffsetMinutes),
  );
  url.searchParams.set("limit", String(config.sub2ApiLimit));
  url.searchParams.set("timezone", config.sub2ApiTimezone);
}

async function fetchSub2ApiData(config, range) {
  if (!isConfigured(config)) {
    throw new Error("Sub2API adapter is not configured");
  }

  const rankingUrl = new URL(
    `${config.sub2ApiBaseUrl}${config.sub2ApiRankingPath}`,
  );
  sub2ApiRangeParams(rankingUrl, range, config);
  const rankingPayload = await requestJson(
    rankingUrl,
    authHeaders(config, "sub2api"),
    config.timeoutMs,
  );
  const rows = normalizeSub2ApiRanking(rankingPayload, range.end);

  let historyRows = rows;
  try {
    const trendUrl = new URL(`${config.sub2ApiBaseUrl}${config.sub2ApiTrendPath}`);
    sub2ApiRangeParams(trendUrl, range, config);
    trendUrl.searchParams.set("granularity", "day");
    const trendPayload = await requestJson(
      trendUrl,
      authHeaders(config, "sub2api"),
      config.timeoutMs,
    );
    const trend = normalizeSub2ApiTrend(
      trendPayload,
      config.timezoneOffsetMinutes,
    );
    if (trend.length > 0) historyRows = trend;
  } catch {
    // The ranking endpoint is sufficient for the live board. Trend data is an
    // enhancement and may not exist on older Sub2API deployments.
  }

  let stationTopModel = "";
  try {
    const modelsUrl = new URL(`${config.sub2ApiBaseUrl}${config.sub2ApiModelsPath}`);
    modelsUrl.searchParams.set("start_date", dateInTimezone(range.start, config.timezoneOffsetMinutes));
    modelsUrl.searchParams.set("end_date", dateInTimezone(Math.max(range.start, range.end - 1), config.timezoneOffsetMinutes));
    modelsUrl.searchParams.set("timezone", config.sub2ApiTimezone);
    const modelsPayload = await requestJson(
      modelsUrl,
      authHeaders(config, "sub2api"),
      config.timeoutMs,
    );
    const list = Array.isArray(modelsPayload?.data?.models) ? modelsPayload.data.models : [];
    let bestTokens = -1;
    for (const item of list) {
      const tok = Number(item?.total_tokens ?? item?.tokens ?? 0);
      const name = String(item?.model ?? item?.model_name ?? "").trim();
      if (name && Number.isFinite(tok) && tok > bestTokens) {
        bestTokens = tok;
        stationTopModel = name;
      }
    }
  } catch {
    // Optional Sub2API models distribution endpoint for favorite AI squad affinity
  }

  return { rows, historyRows, stationTopModel };
}

export async function fetchUsageData(config, range) {
  return config.source === "sub2api"
    ? fetchSub2ApiData(config, range)
    : fetchNewApiData(config, range);
}

export function createRankingService(config, fetchData = fetchUsageData) {
  const cache = new Map();

  async function resolveData(range) {
    const result = await fetchData(config, range);
    return Array.isArray(result) ? { rows: result, historyRows: result } : result;
  }

  return async function getRanking(period = "week", limit = 10, currentUser = null) {
    const normalizedPeriod = normalizePeriod(period);
    const cacheKey = `${config.source}:${normalizedPeriod}:${limit}:${currentUser?.id ?? 0}`;
    const now = Date.now();
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > now) return cached.value;

    const primaryRange = getPeriodRange(
      normalizedPeriod,
      now,
      config.timezoneOffsetMinutes
    );
    const historyRange = getPeriodRange(
      normalizedPeriod === "today" ? "week" : normalizedPeriod,
      now,
      config.timezoneOffsetMinutes
    );
    const [primaryData, historyData] = await Promise.all([
      resolveData(primaryRange),
      resolveData(historyRange),
    ]);
    const value = buildRankingSnapshot({
      rows: primaryData.rows,
      historyRows: historyData.historyRows ?? historyData.rows,
      stationTopModel: primaryData.stationTopModel || historyData.stationTopModel || "",
      period: normalizedPeriod,
      start: primaryRange.start,
      end: primaryRange.end,
      nowSeconds: Math.floor(now / 1000),
      timezoneOffsetMinutes: config.timezoneOffsetMinutes,
      limit,
      source: config.source,
      currentUser,
    });
    cache.set(cacheKey, { expiresAt: now + config.cacheMs, value });
    return value;
  };
}

export function createApp(
  config = getConfig(),
  fetchData = fetchUsageData,
  resolveUser = resolveCurrentUser,
  lottery,
  points = createSitePointsService(config),
  engagement = createEngagementStore({
    filePath: config.dataDir ? path.join(config.dataDir, "engagement.json") : "",
  }),
) {
  const getRanking = createRankingService(config, fetchData);
  const previewLottery = lottery?.previewOnly ? lottery : createLotteryService();
  const liveLottery = lottery && !lottery.previewOnly ? lottery : createPointsLotteryService(config);

  async function resolveOptionalUser(req) {
    try {
      return await resolveUser(
        config,
        req.headers.authorization,
        req.headers.cookie,
        req.headers["new-api-user"],
      );
    } catch {
      return null;
    }
  }

  async function resolveLotteryUser(req, url) {
    const isPreview = url.searchParams.get("preview") === "1"
      && String(req.headers["x-lottery-preview"] || "") === "1";
    if (isPreview && config.lotteryPreviewEnabled === true) return { id: "preview-user", name: "预览用户", lotteryPreview: true };
    if (isPreview) return null;
    try {
      return await resolveUser(
        config,
        req.headers.authorization,
        req.headers.cookie,
        req.headers["new-api-user"],
      );
    } catch {
      return null;
    }
  }

  return async function handle(req, res) {
    applyCors(req, res, config);
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    // Unified Gateway Contract: map /api/v1/game/* onto the same handlers as legacy /api/*
    const normalizedPath = url.pathname.startsWith("/api/v1/game/")
      ? `/api/${url.pathname.slice("/api/v1/game/".length)}`
      : url.pathname;

    if (req.method === "GET" && url.pathname === "/healthz") {
      const configured = isConfigured(config);
      jsonResponse(res, configured ? 200 : 503, {
        ok: configured,
        service: "oh-haolema-ranking-adapter",
        source: config.source,
        configured,
      });
      return;
    }

    if (req.method === "GET" && normalizedPath === "/api/capabilities") {
      const configured = isConfigured(config);
      const hasPoints = Boolean(config.pointsBaseUrl && config.pointsSiteToken);
      jsonResponse(res, 200, {
        success: true,
        data: {
          contractVersion: "v1",
          provider: "adapter",
          source: config.source,
          configured,
          mode: configured ? "live" : "demo",
          features: {
            ranking: configured,
            currentUser: configured,
            points: hasPoints,
            engagement: true,
            decor: true,
            bunker: true,
            lottery: hasPoints || config.lotteryPreviewEnabled === true,
          },
        },
      });
      return;
    }

    if (
      normalizedPath === "/api/engagement" ||
      normalizedPath.startsWith("/api/engagement/") ||
      normalizedPath === "/api/bunker" ||
      normalizedPath.startsWith("/api/bunker/")
    ) {
      try {
        const user = await resolveOptionalUser(req);
        const guestHeader = String(req.headers["x-game-guest"] || "").trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 36);
        const actorKey = user?.id ? `u:${user.id}` : guestHeader ? `g:${guestHeader}` : "";
        const actorName = user?.name || (guestHeader ? `堡主 ${guestHeader.slice(0, 6)}` : "试玩堡主");
        if (!actorKey) {
          jsonResponse(res, 401, { success: false, code: "unauthorized", message: "请先登录或启用试玩档案" });
          return;
        }
        if (req.method === "GET" && (normalizedPath === "/api/engagement" || normalizedPath === "/api/bunker")) {
          const stTokens = Number(url.searchParams.get("stationTokens") || 0);
          jsonResponse(res, 200, { success: true, data: engagement.getView(actorKey, actorName, new Date(), stTokens) });
          return;
        }
        if (req.method === "GET" && normalizedPath === "/api/bunker/visit") {
          const targetUserId = url.searchParams.get("targetUserId") || "";
          const targetName = url.searchParams.get("targetName") || "";
          jsonResponse(res, 200, { success: true, data: engagement.getNeighborBunker(actorKey, targetUserId, targetName) });
          return;
        }
        if (req.method === "POST") {
          const body = await readJsonBody(req, 8192);
          if (normalizedPath === "/api/engagement/checkin") {
            jsonResponse(res, 200, { success: true, data: engagement.checkin(actorKey, actorName) });
            return;
          }
          if (normalizedPath === "/api/engagement/kudos") {
            jsonResponse(res, 200, { success: true, data: engagement.giveKudos(actorKey, body?.targetUserId, actorName) });
            return;
          }
          if (normalizedPath === "/api/engagement/practice") {
            jsonResponse(res, 200, { success: true, data: engagement.submitPractice(actorKey, body?.score, actorName) });
            return;
          }
          if (normalizedPath === "/api/engagement/boss-egg") {
            jsonResponse(res, 200, { success: true, data: engagement.claimBossEgg(actorKey, body?.hits, actorName) });
            return;
          }
          if (normalizedPath === "/api/engagement/decor") {
            jsonResponse(res, 200, {
              success: true,
              data: engagement.unlockOrEquipDecor(actorKey, body?.itemId, body?.action, actorName),
            });
            return;
          }
          if (normalizedPath === "/api/bunker/unlock") {
            jsonResponse(res, 200, { success: true, data: engagement.unlockFloor(actorKey, body?.floorId, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/upgrade") {
            jsonResponse(res, 200, { success: true, data: engagement.upgradeFloor(actorKey, body?.floorId, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/tech/upgrade") {
            jsonResponse(res, 200, { success: true, data: engagement.upgradeTech(actorKey, body?.techId, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/collect") {
            jsonResponse(res, 200, { success: true, data: engagement.collectIdleYield(actorKey, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/event") {
            jsonResponse(res, 200, { success: true, data: engagement.handleBunkerEvent(actorKey, body?.kind, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/crew/recruit") {
            jsonResponse(res, 200, { success: true, data: engagement.recruitCrew(actorKey, body?.crewId, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/crew/assign") {
            jsonResponse(res, 200, { success: true, data: engagement.assignCrew(actorKey, body?.crewId, body?.floorId, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/crew/star") {
            jsonResponse(res, 200, { success: true, data: engagement.starUpCrew(actorKey, body?.crewId, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/chip/equip") {
            jsonResponse(res, 200, { success: true, data: engagement.equipChip(actorKey, body?.floorId, body?.slotIndex, body?.chipId, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/chip/upgrade") {
            jsonResponse(res, 200, { success: true, data: engagement.upgradeChip(actorKey, body?.chipId, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/gacha/roll") {
            jsonResponse(res, 200, { success: true, data: engagement.rollGacha(actorKey, body?.count, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/vip/greet") {
            jsonResponse(res, 200, { success: true, data: engagement.greetAiVip(actorKey, body?.vipId, Boolean(body?.useInvite), actorName, new Date(), Boolean(body?.isFavoriteModel), Number(body?.count || 1)) });
            return;
          }
          if (normalizedPath === "/api/bunker/milestone/claim") {
            jsonResponse(res, 200, { success: true, data: engagement.claimStationMilestone(actorKey, body?.tierId, body?.stationTokens, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/expedition/start") {
            jsonResponse(res, 200, { success: true, data: engagement.startExpedition(actorKey, body?.missionId, body?.crewId, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/expedition/claim") {
            jsonResponse(res, 200, { success: true, data: engagement.claimExpedition(actorKey, body?.expeditionId, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/season/claim") {
            jsonResponse(res, 200, { success: true, data: engagement.claimSeasonReward(actorKey, body?.level, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/achievement/claim") {
            jsonResponse(res, 200, { success: true, data: engagement.claimAchievement(actorKey, body?.achievementId, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/ascend") {
            jsonResponse(res, 200, { success: true, data: engagement.ascendBunker(actorKey, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/relic/upgrade") {
            jsonResponse(res, 200, { success: true, data: engagement.upgradeRelic(actorKey, body?.relicId, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/stress-test") {
            jsonResponse(res, 200, { success: true, data: engagement.startStressTest(actorKey, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/vip/gift") {
            jsonResponse(res, 200, { success: true, data: engagement.giftAiVip(actorKey, body?.vipId, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/vip/advisor") {
            jsonResponse(res, 200, { success: true, data: engagement.setAdvisorVip(actorKey, body?.vipId, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/chip/forge") {
            jsonResponse(res, 200, { success: true, data: engagement.forgeChip(actorKey, body?.chipId, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/alchemy/brew") {
            jsonResponse(res, 200, { success: true, data: engagement.brewAlchemy(actorKey, body, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/visit/help") {
            jsonResponse(res, 200, { success: true, data: engagement.helpNeighbor(actorKey, body?.targetUserId, body?.targetName, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/wonder/contribute") {
            jsonResponse(res, 200, { success: true, data: engagement.contributeWonder(actorKey, body?.stationTokens, actorName) });
            return;
          }
          if (normalizedPath === "/api/bunker/wonder/claim") {
            jsonResponse(res, 200, { success: true, data: engagement.claimWonderTier(actorKey, body?.tier, body?.stationTokens, actorName) });
            return;
          }
        }
        jsonResponse(res, 404, { success: false, code: "not_found" });
      } catch (error) {
        jsonResponse(res, Number(error?.status) || 400, {
          success: false,
          code: error?.code || "engagement_error",
          message: error instanceof Error ? error.message : "互动请求失败",
        });
      }
      return;
    }

    if (normalizedPath.startsWith("/api/points/")) {
      try {
        const action = normalizedPath.slice("/api/points/".length);
        if (!(action === "account" && ["GET", "POST"].includes(req.method)) && !(action === "checkin" && req.method === "POST")) {
          jsonResponse(res, 404, { success: false, code: "not_found" });
          return;
        }
        if (req.method === "POST") {
          if (!config.corsOrigins.includes(req.headers.origin) || req.headers["sec-fetch-site"] === "cross-site" ||
              String(req.headers["content-type"] || "").split(";")[0].trim() !== "application/json") {
            jsonResponse(res, 403, { success: false, code: "invalid_origin", message: "请从本站页面操作" });
            return;
          }
          const body = await readJsonBody(req, 2048);
          if (!body || Array.isArray(body) || typeof body !== "object" || Object.keys(body).length) {
            jsonResponse(res, 400, { success: false, code: "invalid_body", message: "积分请求无效" });
            return;
          }
        }
        let user;
        try { user = await resolveUser(config, req.headers.authorization, req.headers.cookie, req.headers["new-api-user"]); }
        catch (error) {
          const expired = error?.status === 401 || error?.status === 403;
          jsonResponse(res, expired ? 401 : 503, { success: false, code: expired ? "unauthorized" : "auth_unavailable", message: expired ? "请重新登录" : "登录状态暂时无法确认，请稍后重试" });
          return;
        }
        if (!user || user.lotteryPreview) {
          jsonResponse(res, 401, { success: false, code: "unauthorized", message: "登录后可查看积分" });
          return;
        }
        const page = { limit: Number(url.searchParams.get("limit") ?? 20), offset: Number(url.searchParams.get("offset") ?? 0) };
        const result = await points.request(user.id, action, req.method, page);
        jsonResponse(res, 200, { success: true, ...result });
      } catch (error) {
        jsonResponse(res, Number(error?.status) || 503, { success: false, code: error?.code || "points_unavailable", message: error?.message || "积分服务暂时不可用" });
      }
      return;
    }

    if ((req.method === "GET" || req.method === "POST") && normalizedPath.startsWith("/api/lottery/")) {
      const user = await resolveLotteryUser(req, url);
      if (!user) {
        jsonResponse(res, 401, { success: false, code: "unauthorized", message: "lottery session required" });
        return;
      }
      try {
        const service = user.lotteryPreview ? previewLottery : liveLottery;
        if (req.method === "GET" && normalizedPath === "/api/lottery/state") {
          jsonResponse(res, 200, { success: true, data: await service.getState(user.id) });
          return;
        }
        if (req.method === "POST" && normalizedPath === "/api/lottery/draw") {
          const body = await readJsonBody(req);
          const data = await service.draw({
            userId: user.id,
            count: body?.count,
            idempotencyKey: req.headers["idempotency-key"],
          });
          jsonResponse(res, 200, { success: true, data });
          return;
        }
        if (req.method === "POST" && normalizedPath === "/api/lottery/exchange") {
          const body = await readJsonBody(req);
          const data = await service.exchangePoints({
            userId: user.id,
            count: body?.count,
          });
          jsonResponse(res, 200, { success: true, data });
          return;
        }
        jsonResponse(res, 404, { success: false, code: "not_found" });
      } catch (error) {
        const message = error instanceof Error ? error.message : "lottery error";
        const status = Number(error?.status) || 500;
        jsonResponse(res, status, {
          success: false,
          code: error?.code || "lottery_error",
          message,
        });
      }
      return;
    }

    if (req.method === "GET" && normalizedPath === "/api/ranking") {
      const period = normalizePeriod(url.searchParams.get("period") || "week");
      const requestedLimit = Number(url.searchParams.get("limit") || 10);
      const limit = Number.isFinite(requestedLimit)
        ? Math.max(1, Math.min(10, Math.trunc(requestedLimit)))
        : 10;
      try {
        let currentUser = null;
        try {
          currentUser = await resolveUser(
            config,
            req.headers.authorization,
            req.headers.cookie,
            req.headers["new-api-user"],
          );
        } catch {
          currentUser = null;
        }
        const data = await getRanking(period, limit, currentUser);
        jsonResponse(res, 200, { success: true, data });
      } catch (error) {
        const message = error instanceof Error ? error.message : "upstream error";
        const status = message.includes("not configured") ? 503 : 502;
        jsonResponse(res, status, {
          success: false,
          code: status === 503 ? "not_configured" : "upstream_unavailable",
          message,
        });
      }
      return;
    }

    jsonResponse(res, 404, { success: false, code: "not_found" });
  };
}

export function startServer(config = getConfig()) {
  const handle = createApp(config);
  const server = http.createServer((req, res) => {
    handle(req, res).catch(() => {
      jsonResponse(res, 500, { success: false, code: "internal_error" });
    });
  });
  server.listen(config.port, config.host, () => {
    console.log(`OH!薅乐马 NewAPI adapter listening on ${config.host}:${config.port}`);
  });
  return server;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  startServer();
}
