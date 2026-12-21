import "./bunker.css";
import {
  BunkerCanvas,
  getFloorVisualTier,
  getNextVisualTierInfo,
  getVisualTierLabel,
} from "./BunkerCanvas";
import { OVERCLOCK_TIERS, buildStationMilestones, computeOverclock, floorMilestoneMultiplier } from "./catalog";
import {
  installButtonRippleSystem,
  showEvolutionRibbon,
  spawnFloatingDelta,
  spawnFlyingOrbs,
} from "./fxOverlay";
import { BunkerGatewayClient } from "./gatewayClient";
import { uiIcon } from "./icons";
import {
  bindKineticRings,
  bindMagneticWaffles,
  bindMilestoneRails,
  bindWaterfallCharts,
  hydrateSpringSegments,
  installCraftSpotlightTracker,
  renderKineticRingHtml,
  renderMagneticWaffleHtml,
  renderMilestoneRailHtml,
  renderYieldWaterfallHtml,
  updateRollingNumber,
} from "./kineticWidgets";
import { renderBunkerPosterDataUrl } from "./posterExport";
import { BunkerSoundEngine } from "./sound";
import type {
  BunkerAppData,
  BunkerFloorState,
  BunkerRankingSnapshot,
  FloorId,
  GachaRewardItem,
  NeighborBunkerSnapshot,
  RankingPeriod,
  UndergroundFloorId,
} from "./types";

type ActivePanel = "none" | "build" | "crew" | "gacha" | "ranking" | "quests" | "codex";
type BuildTab = "floors" | "tech" | "alchemy" | "prestige";
type CrewTab = "roster" | "synergies" | "vips" | "expeditions";
type RankTab = "tokens" | "bunker" | "wonder" | "milestones";
type QuestTab = "daily" | "season" | "achievements";
type CodexTab = "overclock" | "chips" | "collection" | "poster";

const MODE_LABELS: Record<string, string> = {
  "sub2api-embedded": "Sub2API 实时",
  sub2api: "Sub2API 实时",
  newapi: "NewAPI 实时",
  demo: "演示模式",
};

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function fmtTokens(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(Math.round(n));
}

function fmtDuration(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}时${String(m).padStart(2, "0")}分`;
  return `${m}分${String(r).padStart(2, "0")}秒`;
}

const TUTORIAL_KEY = "oh_haolema_tutorial_v1";

interface TutorialStep {
  title: string;
  body: string;
  tip: string;
  target?: string;
  position: "top" | "bottom";
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    title: "欢迎入驻 3A 算力地堡",
    body: "你是本座地下算力地堡的总控堡主！地堡 24 小时自动挂机产出游戏积分，用于向下开挖 B1 到 B10、招募 3A 小马船员、抽扭蛋与收集官方 AI 天团。游戏积分与真实网关钱包严格隔离，放心畅玩。",
    tip: "电脑端支持滚轮上下逛楼层、鼠标拖拽平移；手机端支持单指任意滑动与双指捏合缩放。",
    position: "bottom",
  },
  {
    title: "第 1 步：先收第一桶离线产出",
    body: "地堡哪怕离线也会持续蓄能（升级科技与星核圣物最高可扩至 72 小时）。点击右上角高亮的「收取产出」按钮，立刻把已蓄积的积分收入囊中！",
    tip: "点击场景里冒出的冰红茶、液冷泄压、撸橘猫或矿脉气泡，也能随时领额外积分。",
    target: "[data-collect-idle]",
    position: "bottom",
  },
  {
    title: "第 2 步：向下开挖与 5 级质变跃迁",
    body: "点击底部「建设」即可开挖新楼层（B1~B10）和研发 6 大地堡科技。每层升到 Lv.5、Lv.10、Lv.15 都会触发产速翻倍质变；发育成熟后还能在「纪元飞升」重置楼层拿星核永久倍增，连续玩数月不停歇！",
    tip: "直接点击画面里的任意楼层，也能呼出快捷操作卡片，随时插装楼层增益芯片。",
    target: '[data-dock="build"]',
    position: "top",
  },
  {
    title: "第 3 步：小马派驻、地心远征与 AI 天团",
    body: "点击底部「马团」可将 10 位 3A 小马分配到专精楼层激活岗位共鸣，还能派出 15 分钟到 24 小时的「地心远征」定时收菜，或用 VIP 邀请函请哈吉米、C 妹、G 妹等 8 位官方 AI 天团坐电梯来串门送礼。",
    tip: "B3 扭蛋机支持 10 抽 SR 保底与 30 抽 SSR 保底，每日签到和远征都会白送免费扭蛋币。",
    target: '[data-dock="crew"]',
    position: "top",
  },
  {
    title: "第 4 步：每天 1 分钟正反馈闭环",
    body: "点击底部「任务」完成每日连签（满 30 天颁授永久全勤勋章），所有操作都会推进 30 级免费「月度赛季通行证」和 24 项永久产速「终身成就」。平时使用 API 消耗的 Token 还会自动激活顶部青色超频倍率！",
    tip: "如果在内嵌窗口里觉得画面偏小，点右上角「大屏」按钮即可一键全屏或独立大窗畅玩。随时可点右上角「?」重看本教程。",
    target: '[data-dock="quests"]',
    position: "top",
  },
];

const COW_BOSS_MASCOT_SVG = `
<svg width="40" height="40" viewBox="0 0 40 40" fill="none" aria-hidden="true">
  <path d="M9 14c-3-3-3-7 0-9 1 3 3 4 5 5M31 14c3-3 3-7 0-9-1 3-3 4-5 5" stroke="#f2cf84" stroke-width="2" stroke-linecap="round"/>
  <rect x="9" y="10" width="22" height="20" rx="9" fill="#f7efe0" stroke="#341d15" stroke-width="1.6"/>
  <path d="M10 14c4 0 6 3 5 6h-5zM25 12c3 0 5 2 5 5h-5z" fill="#3a322d"/>
  <rect x="11" y="17" width="8" height="4.5" rx="1.8" fill="#1c222e"/>
  <rect x="21" y="17" width="8" height="4.5" rx="1.8" fill="#1c222e"/>
  <path d="M19 19h2" stroke="#1c222e" stroke-width="1.6"/>
  <rect x="13" y="24" width="14" height="7" rx="3.5" fill="#ebb2b8" stroke="#341d15" stroke-width="1.4"/>
  <circle cx="17" cy="27.5" r="1.1" fill="#341d15"/>
  <circle cx="23" cy="27.5" r="1.1" fill="#341d15"/>
  <path d="M14 33c4 2.5 8 2.5 12 0" stroke="#e8b55c" stroke-width="2.2" stroke-linecap="round"/>
</svg>`;

class BunkerGameApp {
  private readonly gateway = new BunkerGatewayClient();
  private readonly sound = new BunkerSoundEngine();
  private canvas!: BunkerCanvas;

  private appData: BunkerAppData | null = null;
  private ranking: BunkerRankingSnapshot | null = null;
  private weeklyStationTokens = 0;
  private period: RankingPeriod = "week";
  private activePanel: ActivePanel = "none";
  private buildTab: BuildTab = "floors";
  private crewTab: CrewTab = "roster";
  private rankTab: RankTab = "tokens";
  private questTab: QuestTab = "daily";
  private codexTab: CodexTab = "overclock";
  private selectedFloor: FloorId | null = null;
  private busyAction = false;
  private loadError = "";

  private gachaSpinning = false;
  private gachaJustRolled = false;
  private lastGachaRewards: GachaRewardItem[] = [];
  private toastTimer = 0;
  private toastLeaveTimer = 0;
  private closeModalTimer = 0;
  private closeInspectorTimer = 0;
  private lastFlashKey = "";
  private flashClearTimer = 0;
  private justEvolvedTier = false;
  private lastPaneKey = "";
  private tutorialStep = -1;
  private visitingNeighbor: NeighborBunkerSnapshot | null = null;
  private alchemyParams = { temp: "balanced", context: "128k", batch: "steady" };
  private alchemyBrewing = false;
  private lastAlchemyResult: { message: string; isOom: boolean } | null = null;
  private welcomeReportVisible = false;
  private posterDataUrl = "";
  private readonly isEmbedded = new URLSearchParams(window.location.search).get("embed") === "1" || window.self !== window.top;

  constructor(private readonly root: HTMLElement) {
    this.mountShell();
    installCraftSpotlightTracker(this.root);
    installButtonRippleSystem(this.root);
    this.initCanvas();
    this.bindEvents();
    this.installDebugHook();
    void this.bootstrap();
  }

  private captureAnchorPoint(el?: HTMLElement | null): { x: number; y: number } | null {
    if (!el) return null;
    const vp = this.root.querySelector<HTMLElement>(".bunker-viewport") ?? this.root;
    const vpRect = vp.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (r.width <= 0 && r.height <= 0) return null;
    return {
      x: r.left - vpRect.left + r.width * 0.5,
      y: r.top - vpRect.top,
    };
  }

  private triggerRowFlash(key: string): void {
    this.lastFlashKey = key;
    if (this.flashClearTimer) window.clearTimeout(this.flashClearTimer);
    this.flashClearTimer = window.setTimeout(() => {
      this.lastFlashKey = "";
      this.justEvolvedTier = false;
      this.root.querySelectorAll(".is-just-upgraded").forEach((n) => n.classList.remove("is-just-upgraded"));
      this.root.querySelectorAll(".is-just-reached").forEach((n) => n.classList.remove("is-just-reached"));
    }, 920);
  }

  private pulseInspectorFlash(): void {
    const el = this.root.querySelector<HTMLElement>("[data-floor-inspector]");
    if (!el || el.hidden) return;
    el.classList.remove("is-just-upgraded");
    void el.offsetWidth;
    el.classList.add("is-just-upgraded");
    window.setTimeout(() => el.classList.remove("is-just-upgraded"), 740);
  }

  private closeInspector(immediate = false): void {
    const el = this.root.querySelector<HTMLElement>("[data-floor-inspector]");
    this.selectedFloor = null;
    this.canvas.setSelectedFloor(null);
    if (!el || el.hidden) return;
    if (this.closeInspectorTimer) {
      window.clearTimeout(this.closeInspectorTimer);
      this.closeInspectorTimer = 0;
    }
    if (immediate) {
      el.classList.remove("is-closing");
      el.hidden = true;
      return;
    }
    el.classList.add("is-closing");
    this.closeInspectorTimer = window.setTimeout(() => {
      el.hidden = true;
      el.classList.remove("is-closing");
      this.closeInspectorTimer = 0;
    }, 155);
  }

  private mountShell(): void {
    const brand = this.gateway.getBrandConfig();
    if (brand.title) {
      document.title = `${brand.emblem} ${brand.title}`;
    }
    this.root.innerHTML = `
      <div class="bunker-viewport ${this.isEmbedded ? "is-embedded" : ""}">
        <div class="bunker-stage-host" data-stage-host></div>

        <header class="hud-top">
          <div class="hud-group">
            <div class="brass-panel craft-surface brand-plaque">
              <span class="brand-emblem">${esc(brand.emblem)}</span>
              <div class="brand-title">
                <span class="brand-name">${esc(brand.title)}</span>
                <span class="brand-status">
                  <i class="live-dot" data-live-dot></i>
                  <span data-mode-text>载入中</span>
                </span>
              </div>
            </div>

            <div class="brass-panel craft-surface gauge-strip">
              <button type="button" class="gauge-cell" data-open="build" title="地堡积分与建设 (快捷键 1)">
                ${uiIcon("coin", 15)}
                <span class="gauge-num" data-hud-points>--</span>
                <span class="gauge-label" data-hud-unit>${esc(brand.pointsLabel)}</span>
              </button>
              <button type="button" class="gauge-cell" data-open="build" title="地堡深度与繁荣度 (快捷键 1)">
                ${uiIcon("layers", 15)}
                <span class="gauge-num" data-hud-depth>B2</span>
                <span class="gauge-label">繁荣 <span data-hud-prosperity>0</span></span>
              </button>
              <button type="button" class="gauge-cell" data-open="codex" title="个人 Token 算力超频与荣誉工牌 (快捷键 6)">
                ${uiIcon("bolt", 15)}
                <span class="gauge-num is-cyan" data-hud-tokens>--</span>
                <span class="overclock-pill" data-hud-overclock>1.0x</span>
              </button>
            </div>
          </div>

          <div class="hud-group">
            <button type="button" class="brass-panel fever-hud-btn" data-stress-btn title="拉闸开启压力测试（10 分钟全堡 2x Fever 超频）">
              ${uiIcon("flame", 14)}
              <span data-stress-label>压测 2x</span>
            </button>
            <button type="button" class="collect-btn" data-collect-idle title="收取离线放置产出 (快捷键 Space)" disabled>
              ${uiIcon("crate", 15)}
              <span data-collect-label>暂无离线产出</span>
            </button>
            <button type="button" class="brass-panel square-btn" data-open-tutorial title="新手教程" aria-label="新手教程">
              ${uiIcon("help", 16)}
            </button>
            <button type="button" class="brass-panel square-btn" data-toggle-sound title="开关音效" aria-label="开关音效">
              ${uiIcon("soundOff", 16)}
            </button>
            <button type="button" class="brass-panel square-btn" data-open="codex" title="图鉴与超频工牌 (快捷键 6)" aria-label="图鉴与超频工牌">
              ${uiIcon("codex", 16)}
            </button>
            <button type="button" class="brass-panel square-btn" data-toggle-fullscreen title="${this.isEmbedded ? "独立大屏打开" : "切换全屏"}" aria-label="${this.isEmbedded ? "独立大屏打开" : "切换全屏"}">
              ${uiIcon("expand", 15)}
            </button>
          </div>
        </header>

        <aside class="brass-panel craft-surface floor-inspector" data-floor-inspector hidden></aside>
        <div class="brass-panel craft-surface visit-banner" data-visit-banner hidden></div>

        <div class="brass-panel mobile-zoom-fab" role="group" aria-label="手机端视角缩放">
          <button type="button" class="zoom-btn" data-zoom="-" aria-label="缩小">${uiIcon("zoomOut", 14)}</button>
          <button type="button" class="zoom-btn" data-zoom="reset" aria-label="复位">${uiIcon("reset", 14)}</button>
          <button type="button" class="zoom-btn" data-zoom="+" aria-label="放大">${uiIcon("zoomIn", 14)}</button>
        </div>

        <aside class="brass-panel craft-surface tour-card" data-tour-card role="dialog" aria-label="新手引导" hidden></aside>

        <footer class="hud-bottom">
          <div class="hud-bottom-left">
            <div class="brass-panel craft-surface telemetry-card" data-open="quests">
              <div class="telemetry-row">
                <span>放置产出</span>
                <span class="telemetry-val" data-stat-yield>+0/时</span>
              </div>
              <div class="telemetry-row">
                <span>常驻倍率</span>
                <span class="telemetry-val" data-stat-codex>+0%</span>
              </div>
              <div class="telemetry-row">
                <span>月度赛季</span>
                <span class="telemetry-val" data-stat-season>Lv.0/30</span>
              </div>
            </div>
          </div>

          <nav class="brass-panel craft-surface brass-dock" aria-label="地堡功能导航">
            <button type="button" class="dock-btn" data-dock="build" title="地堡建设与炼丹 (快捷键 1)">
              ${uiIcon("pickaxe", 18)}
              <span>建设</span>
              <i class="dock-badge" data-build-badge hidden>0</i>
            </button>
            <button type="button" class="dock-btn" data-dock="crew" title="马团派驻、AI 天团与远征 (快捷键 2)">
              ${uiIcon("crew", 18)}
              <span>马团</span>
              <i class="dock-badge" data-vip-badge hidden>0</i>
            </button>
            <button type="button" class="dock-btn" data-dock="gacha" title="B3 幸运扭蛋机 (快捷键 3)">
              ${uiIcon("gacha", 18)}
              <span>扭蛋</span>
              <i class="dock-badge" data-gacha-badge hidden>0</i>
            </button>
            <button type="button" class="dock-btn" data-dock="ranking" title="全站榜单、串门与奇观共建 (快捷键 4)">
              ${uiIcon("trophy", 18)}
              <span>榜单</span>
            </button>
            <button type="button" class="dock-btn" data-dock="quests" title="每日连签、通行证与成就 (快捷键 5)">
              ${uiIcon("tasks", 18)}
              <span>任务</span>
              <i class="dock-badge" data-quest-badge hidden>0</i>
            </button>
          </nav>

          <div class="hud-bottom-right">
            <div class="brass-panel zoom-bar" role="group" aria-label="视角缩放">
              <button type="button" class="zoom-btn" data-zoom="-" aria-label="缩小">${uiIcon("zoomOut", 15)}</button>
              <button type="button" class="zoom-btn" data-zoom="reset" aria-label="复位">${uiIcon("reset", 15)}</button>
              <button type="button" class="zoom-btn" data-zoom="+" aria-label="放大">${uiIcon("zoomIn", 15)}</button>
            </div>
          </div>
        </footer>

        <div class="modal-backdrop" data-modal-backdrop hidden>
          <div class="brass-panel craft-surface brass-modal" role="dialog" aria-modal="true">
            <div class="modal-header">
              <h2 data-modal-title>地堡蓝图</h2>
              <button type="button" class="close-btn" data-close-modal aria-label="关闭">${uiIcon("close", 14)}</button>
            </div>
            <div class="modal-body" data-modal-body></div>
          </div>
        </div>

        <div class="modal-backdrop" data-welcome-backdrop hidden>
          <div class="brass-panel craft-surface welcome-card" data-welcome-card role="dialog" aria-modal="true" aria-label="值守归来战报"></div>
        </div>

        <div class="brass-panel toast-banner" data-toast role="status" hidden></div>
      </div>
    `;
  }

  private initCanvas(): void {
    const host = this.root.querySelector<HTMLElement>("[data-stage-host]")!;
    this.canvas = new BunkerCanvas(host, {
      onSelectFloor: (floorId) => {
        this.sound.playClick();
        if (floorId === "b2" || floorId === "b5" || floorId === "b8") this.sound.setAmbientTheme("cool");
        else if (floorId === "b4" || floorId === "b7" || floorId === "b9") this.sound.setAmbientTheme("cavern");
        else this.sound.setAmbientTheme("warm");
        if (this.visitingNeighbor) return;
        this.selectedFloor = floorId;
        this.renderInspector();
      },
      onElevatorArrive: () => {
        this.sound.playElevatorDing();
      },
      onTriggerEvent: (kind, x, y) => {
        if (kind === "pet_cat") this.sound.playMeow();
        else if (kind === "steam_vent") this.sound.playSteam();
        else this.sound.playCoin();

        void this.gateway.triggerEvent(kind).then((res) => {
          this.appData = res.data;
          this.syncCanvas();
          this.updateHud();
          const drop = res.extraDrop ? ` ${res.extraDrop}` : "";
          const suffix = res.awarded > 0 ? `${res.critical ? "暴击 x2 " : ""}+${res.awarded}${drop}` : "已达上限";
          this.canvas.spawnFloater(x, y, `${res.label} ${suffix}`, res.critical ? "#ffd866" : "#ffe27a");
          this.showToast(res.awarded > 0 ? `${res.critical ? "超频暴击 x2 " : ""}${res.label}，获得 ${res.awarded} 积分${res.extraDrop ? `与 ${res.extraDrop}` : ""}` : "今日事件奖励已领满");
        });
      },
      onClickBoss: (hits) => {
        this.sound.playClick();
        if (hits === 10) {
          void this.gateway.claimBossEgg(hits).then((res) => {
            this.appData = res.data;
            this.updateHud();
            if (res.awarded > 0) {
              this.sound.playCoin();
              this.showToast(`牛老板巡检任务达成，获得 ${res.awarded} 积分`);
            }
          });
        } else if (hits < 10) {
          this.showToast(`汇报进度 ${hits}/10`);
        }
      },
      onClickGacha: () => {
        this.sound.playClick();
        this.openPanel("gacha");
      },
      onClickWonder: () => {
        this.sound.playClick();
        this.rankTab = "wonder";
        this.openPanel("ranking");
      },
      onPokeAdvisor: () => {
        this.sound.playClick();
      },
      onGreetVip: (vipId, fromInvite, x, y) => {
        const isFavorite = Boolean(this.ranking?.favoriteVipId && this.ranking.favoriteVipId === vipId);
        if (isFavorite) this.sound.playEvolution();
        else this.sound.playUpgrade();
        void this.gateway.greetAiVip(vipId, fromInvite, isFavorite).then((res) => {
          this.appData = res.data;
          this.syncCanvas();
          this.updateHud();
          if (this.activePanel !== "none") this.renderPanel();
          if (res.ok) {
            const label = res.extra ? `+${res.awarded} 积分 ${res.extra}` : `+${res.awarded} 积分`;
            this.canvas.spawnFloater(x, y, `${res.name} ${label}`, isFavorite ? "#ffd866" : "#7eeeff");
            if (isFavorite) {
              showEvolutionRibbon(this.root, "主力模型共鸣", `${res.name} 特别礼盒`, `+${res.awarded} 积分 双倍羁绊`, "gold");
            } else {
              this.showToast(`接待「${res.name}」成功：+${res.awarded} 积分${res.extra ? `，${res.extra}` : ""}`);
            }
          } else {
            this.showToast(res.extra || "接待失败");
          }
        });
      },
    });
  }

  private bindEvents(): void {
    this.root.querySelectorAll<HTMLElement>("[data-open]").forEach((el) => {
      el.addEventListener("click", () => {
        this.sound.playClick();
        this.openPanel(el.dataset.open as ActivePanel);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>("[data-dock]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.sound.playClick();
        const target = btn.dataset.dock as ActivePanel;
        if (this.activePanel === target) this.closePanel();
        else this.openPanel(target);
      });
    });

    this.root.querySelector<HTMLButtonElement>("[data-collect-idle]")?.addEventListener("click", (e) => {
      if (this.busyAction) return;
      this.busyAction = true;
      const origin = this.captureAnchorPoint(e.currentTarget as HTMLElement);
      void this.gateway
        .collectIdle()
        .then((res) => {
          this.appData = res.data;
          this.syncCanvas();
          this.updateHud();
          if (res.collected > 0) {
            this.sound.playUpgrade();
            this.canvas.celebrateFloor(
              "b2",
              `${res.critical ? "超级暴击 x2 " : "收取离线产出 "}+${res.collected}`,
              res.critical ? "#ffd866" : "#57d68d",
              res.critical ? "milestone" : "normal",
            );
            spawnFloatingDelta(
              this.root,
              origin,
              `${res.critical ? "暴击 x2 " : ""}+${res.collected} 积分`,
              res.critical ? "gold" : "ok",
            );
            spawnFlyingOrbs(this.root, origin, "[data-hud-points]", res.critical ? 10 : 7, res.critical ? "gold" : "ok");
            this.showToast(`${res.critical ? "触发超频暴击 x2，双倍" : "已"}收取离线产出 ${res.collected} 积分（+20 赛季经验）`);
            if (this.tutorialStep === 1) {
              this.tutorialStep = 2;
              this.renderTutorial();
            }
          }
        })
        .finally(() => {
          this.busyAction = false;
        });
    });

    this.root.querySelector<HTMLButtonElement>("[data-open-tutorial]")?.addEventListener("click", () => {
      this.sound.playClick();
      this.closePanel();
      this.startTutorial(0);
    });

    this.root.querySelector<HTMLButtonElement>("[data-stress-btn]")?.addEventListener("click", (e) => {
      void this.handleStartStressTest(e.currentTarget as HTMLElement);
    });

    this.root.querySelector<HTMLButtonElement>("[data-toggle-fullscreen]")?.addEventListener("click", () => {
      this.sound.playClick();
      if (this.isEmbedded) {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete("embed");
        window.open(cleanUrl.toString(), "_blank", "noopener");
        return;
      }
      if (!document.fullscreenElement) {
        void document.documentElement.requestFullscreen?.().catch(() => {
          this.showToast("当前浏览器未允许全屏模式");
        });
      } else {
        void document.exitFullscreen?.();
      }
    });

    this.root.querySelector<HTMLButtonElement>("[data-toggle-sound]")?.addEventListener("click", (e) => {
      const muted = this.sound.toggleMute();
      (e.currentTarget as HTMLElement).innerHTML = muted ? uiIcon("soundOff", 16) : uiIcon("soundOn", 16);
      this.showToast(muted ? "音效已关闭" : "音效已开启");
    });

    this.root.querySelectorAll<HTMLButtonElement>("[data-zoom]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.sound.playClick();
        const act = btn.dataset.zoom;
        if (act === "+") this.canvas.adjustZoom(0.18);
        else if (act === "-") this.canvas.adjustZoom(-0.18);
        else this.canvas.resetCamera();
      });
    });

    const backdrop = this.root.querySelector<HTMLElement>("[data-modal-backdrop]")!;
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) this.closePanel();
    });
    this.root.querySelector("[data-close-modal]")?.addEventListener("click", () => this.closePanel());
    const welcomeBackdrop = this.root.querySelector<HTMLElement>("[data-welcome-backdrop]")!;
    welcomeBackdrop.addEventListener("click", (e) => {
      if (e.target === welcomeBackdrop) this.closeWelcomeReport();
    });

    window.addEventListener("keydown", (e) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inField = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (e.key === "Escape") {
        if (this.welcomeReportVisible) {
          this.closeWelcomeReport();
          return;
        }
        if (this.tutorialStep >= 0) {
          this.finishTutorial(false);
          return;
        }
        this.closePanel();
        this.closeInspector();
        return;
      }
      if (inField || e.metaKey || e.ctrlKey || e.altKey || this.tutorialStep >= 0) return;

      const panelHotkeys: Record<string, ActivePanel> = {
        "1": "build",
        "2": "crew",
        "3": "gacha",
        "4": "ranking",
        "5": "quests",
        "6": "codex",
        c: "codex",
        C: "codex",
      };
      const mapped = panelHotkeys[e.key];
      if (mapped) {
        e.preventDefault();
        this.sound.playClick();
        if (this.welcomeReportVisible) this.closeWelcomeReport();
        if (this.activePanel === mapped) this.closePanel();
        else this.openPanel(mapped);
        return;
      }
      if (e.key === " " && this.activePanel === "none" && !this.welcomeReportVisible) {
        const collectBtn = this.root.querySelector<HTMLButtonElement>("[data-collect-idle]");
        if (collectBtn && !collectBtn.disabled) {
          e.preventDefault();
          collectBtn.click();
        }
      }
    });
  }

  private installDebugHook(): void {
    const params = new URLSearchParams(window.location.search);
    if (params.get("test") !== "1") return;
    (window as unknown as Record<string, unknown>).__bunkerDebug = {
      getState: () => ({
        mode: this.gateway.getCapabilities().mode,
        points: this.appData?.points ?? 0,
        deepestCode: this.appData?.bunker.deepestCode ?? "",
        totalFloors: this.appData?.bunker.totalFloors ?? 0,
        crewOwned: this.appData?.bunker.crew.filter((c) => c.owned).length ?? 0,
        chipsOwned: this.appData?.bunker.chips.filter((c) => c.owned).length ?? 0,
        vipsMet: this.appData?.bunker.codex.vipsMet ?? 0,
        gachaRolls: this.appData?.bunker.gacha.totalRolls ?? 0,
        seasonLevel: this.appData?.bunker.season.level ?? 0,
        seasonXp: this.appData?.bunker.season.xp ?? 0,
        era: this.appData?.bunker.prestige.era ?? 1,
        achievementsTotal: this.appData?.bunker.achievements.totalCount ?? 0,
        activeExpeditions: this.appData?.bunker.expeditions.active.length ?? 0,
        canvas: this.canvas.getDebugSnapshot(),
      }),
      openPanel: (p: ActivePanel) => this.openPanel(p),
      selectFloor: (f: FloorId) => {
        this.selectedFloor = f;
        this.canvas.setSelectedFloor(f);
        this.renderInspector();
      },
      focusFloor: (f: FloorId) => {
        this.selectedFloor = f;
        this.canvas.focusFloor(f);
        this.renderInspector();
      },
      spawnEvent: () => this.canvas.forceSpawnEvent(),
      spawnVip: (vipId?: string, floorId?: UndergroundFloorId) => this.canvas.summonAiVip(vipId, false, floorId),
      setCamera: (camX: number, camY: number, zoom = 1.0) => this.canvas.setCameraInstant(camX, camY, zoom),
      visitNeighbor: (uid: string, name = "") => this.enterVisitMode(uid, name),
      exitVisit: () => this.exitVisitMode(),
      openWelcomeReport: () => this.openWelcomeReport(),
      previewFloorLevels: (overrides: Record<string, number>) => {
        if (!this.appData || this.gateway.getCapabilities().live) return;
        this.appData.bunker.floors = this.appData.bunker.floors.map((f) => {
          const lv = overrides[f.id];
          if (lv === undefined) return f;
          const idx = Math.min(f.tierNames.length - 1, Math.max(0, Math.floor((lv - 1) / 3)));
          return { ...f, unlocked: true, level: lv, tierName: f.tierNames[idx] ?? f.tierName };
        });
        this.syncCanvas();
        this.updateHud();
        this.renderInspector();
      },
    };
  }

  private async bootstrap(): Promise<void> {
    await this.gateway.discover();
    await this.refreshAll();
    this.maybeStartFirstTimeTutorial();
    this.maybeShowWelcomeReport();
    window.setInterval(() => {
      if (!document.hidden) void this.refreshRankingOnly();
    }, 30000);
    window.setInterval(() => {
      if (!document.hidden && this.appData) {
        const fv = this.appData.bunker.fever;
        if (fv.active && fv.until > Date.now()) {
          fv.remainingSec = Math.max(0, Math.ceil((fv.until - Date.now()) / 1000));
          this.updateHud();
        } else if (fv.active && fv.until <= Date.now()) {
          void this.refreshAll();
        }
        if (this.activePanel === "crew" && this.crewTab === "expeditions" && this.appData.bunker.expeditions.active.length > 0) {
          void this.gateway.fetchBunker().then((d) => {
            this.appData = d;
            this.updateHud();
            if (this.activePanel === "crew" && this.crewTab === "expeditions") this.renderPanel();
          });
        }
      }
    }, 1000);
  }

  private async refreshAll(): Promise<void> {
    this.loadError = "";
    try {
      const ranking = await this.gateway.fetchRanking(this.period);
      if (this.period === "week") {
        this.weeklyStationTokens = ranking.totalTokens;
      } else if (this.weeklyStationTokens <= 0) {
        const wkRank = await this.gateway.fetchRanking("week");
        this.weeklyStationTokens = wkRank.totalTokens;
      }
      const bunkerData = await this.gateway.fetchBunker(this.weeklyStationTokens);
      this.appData = bunkerData;
      this.ranking = ranking;
      this.syncCanvas();
      this.updateHud();
      this.renderInspector();
      if (this.activePanel !== "none") this.renderPanel();
    } catch {
      this.loadError = "状态刷新失败";
      this.updateHud();
    }
  }

  private async refreshRankingOnly(): Promise<void> {
    this.ranking = await this.gateway.fetchRanking(this.period);
    if (this.period === "week") {
      this.weeklyStationTokens = this.ranking.totalTokens;
    }
    this.syncCanvas();
    this.updateHud();
    if (this.activePanel === "ranking" || this.activePanel === "codex") this.renderPanel();
  }

  private getOverclock() {
    const personal = this.ranking?.personalTokens ?? 0;
    const chipBonus = this.appData?.bunker.overclockChipBonus ?? 0;
    return computeOverclock(personal, chipBonus);
  }

  private syncCanvas(): void {
    if (!this.appData) return;
    const oc = this.getOverclock();
    if (this.visitingNeighbor) {
      const nb = this.visitingNeighbor;
      this.canvas.setState(nb.floors, nb.crew, nb.vips, this.ranking?.totalTokens ?? 1_000_000, 1.5, {
        advisorVipId: nb.advisorVipId,
        feverActive: false,
        synergies: [],
        isVisiting: true,
        nightOwlActive: this.appData.bunker.nightOwlActive,
      });
      return;
    }
    this.canvas.setState(
      this.appData.bunker.floors,
      this.appData.bunker.crew,
      this.appData.bunker.vips,
      this.ranking?.totalTokens ?? 1_000_000,
      oc.totalMultiplier,
      {
        advisorVipId: this.appData.bunker.advisorVipId,
        favoriteVipId: this.ranking?.favoriteVipId ?? "",
        wonderProgress: this.appData.bunker.wonder.progress,
        feverActive: this.appData.bunker.fever.active,
        synergies: this.appData.bunker.synergies,
        isVisiting: false,
        nightOwlActive: this.appData.bunker.nightOwlActive,
      },
    );
  }

  private async handleStartStressTest(anchorEl?: HTMLElement | null): Promise<void> {
    if (this.busyAction) return;
    this.busyAction = true;
    const origin = this.captureAnchorPoint(anchorEl);
    try {
      const res = await this.gateway.startStressTest();
      this.appData = res.data;
      this.syncCanvas();
      this.updateHud();
      if (this.activePanel !== "none") this.renderPanel();
      if (res.ok) {
        this.sound.playFever();
        this.canvas.triggerCrisisSurge();
        spawnFloatingDelta(this.root, origin, "2x Fever 超频启动", "gold");
        spawnFlyingOrbs(this.root, origin, "[data-stat-yield]", 8, "gold");
        showEvolutionRibbon(this.root, "压力测试", "全堡 2x Fever 暴走启动", "全堡产速与随机事件双倍 10 分钟", "gold");
      } else {
        this.showToast(res.message);
      }
    } finally {
      this.busyAction = false;
    }
  }

  private async enterVisitMode(targetUserId: number | string, targetName = ""): Promise<void> {
    const res = await this.gateway.fetchNeighborBunker(targetUserId, targetName);
    if (!res.ok || !res.neighbor) {
      this.showToast(res.message || "无法串门该地堡");
      return;
    }
    this.visitingNeighbor = res.neighbor;
    this.selectedFloor = null;
    this.canvas.setSelectedFloor(null);
    this.renderInspector();
    this.closePanel();
    this.syncCanvas();
    this.canvas.resetCamera();
    this.renderVisitBanner();
    this.sound.playElevatorDing();
    this.showToast(`已乘黄铜电梯抵达「${res.neighbor.name}」的地下算力地堡`);
  }

  private exitVisitMode(): void {
    this.visitingNeighbor = null;
    this.renderVisitBanner();
    this.syncCanvas();
    this.canvas.resetCamera();
    this.showToast("已返回自家算力地堡");
  }

  private renderVisitBanner(): void {
    const el = this.root.querySelector<HTMLElement>("[data-visit-banner]");
    if (!el) return;
    const nb = this.visitingNeighbor;
    if (!nb) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    const canHelp = !nb.helpedToday && nb.helpsRemainingToday > 0;
    el.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span class="floor-code">串门参观</span>
        <strong>${esc(nb.name)}</strong>
        <span style="font-size:var(--fs-sm);color:var(--ui-text-secondary)">${esc(nb.eraTitle)}  深度 ${esc(nb.deepestCode)}  繁荣 ${nb.prosperity}</span>
      </div>
      <div style="display:flex;align-items:center;gap:6px">
        <button type="button" class="action-btn is-gold" style="height:30px;font-size:12px" data-visit-help ${canHelp ? "" : "disabled"}>
          ${uiIcon("coffee", 13)}
          <span>${nb.helpedToday ? "今日已投喂" : nb.helpsRemainingToday > 0 ? `投喂补给 (余${nb.helpsRemainingToday}次)` : "今日互助已满"}</span>
        </button>
        <button type="button" class="action-btn is-ghost" style="height:30px;font-size:12px" data-visit-exit>返回自家</button>
      </div>
    `;
    el.querySelector("[data-visit-exit]")?.addEventListener("click", () => this.exitVisitMode());
    el.querySelector("[data-visit-help]")?.addEventListener("click", () => {
      void this.gateway.helpNeighbor(nb.targetUserId, nb.name).then((res) => {
        this.appData = res.data;
        if (res.neighbor) this.visitingNeighbor = res.neighbor;
        if (res.ok) {
          this.sound.playCoin();
          this.canvas.celebrateFloor("b1", "邻里互助补给送达", "#57d68d");
        }
        this.updateHud();
        this.renderVisitBanner();
        this.showToast(res.message);
      });
    });
  }

  private updateHud(): void {
    const cap = this.gateway.getCapabilities();
    const dot = this.root.querySelector<HTMLElement>("[data-live-dot]");
    const modeText = this.root.querySelector<HTMLElement>("[data-mode-text]");
    if (dot) dot.classList.toggle("is-demo", !cap.live);
    if (modeText) modeText.textContent = this.loadError || (MODE_LABELS[cap.mode] ?? cap.mode);

    const data = this.appData;
    const b = data?.bunker;
    const oc = this.getOverclock();
    const boostedYield = Math.round((b?.hourlyYield ?? 0) * oc.totalMultiplier);

    const setText = (sel: string, val: string) => {
      const el = this.root.querySelector(sel);
      if (el) el.textContent = val;
    };
    const setRolling = (sel: string, val: string) => {
      const el = this.root.querySelector<HTMLElement>(sel);
      if (el) updateRollingNumber(el, val);
    };
    setRolling("[data-hud-points]", String(data?.points ?? 0));
    const brandUnit = this.gateway.getBrandConfig().pointsLabel;
    setText("[data-hud-unit]", brandUnit !== "积分" ? brandUnit : (data?.pointsLabel ?? "积分"));
    setText("[data-hud-depth]", b?.deepestCode ?? "B1");
    setRolling("[data-hud-prosperity]", String(b?.prosperity ?? 0));
    setText("[data-hud-tokens]", fmtTokens(this.ranking?.totalTokens ?? 0));
    setText("[data-hud-overclock]", `${oc.totalMultiplier}x`);
    setRolling("[data-stat-yield]", `+${boostedYield}/时`);
    setText("[data-stat-codex]", `+${b?.codex.permanentBonusPct ?? 0}%`);
    setText("[data-stat-season]", b ? `Lv.${b.season.level}/${b.season.maxLevel}` : "Lv.0/30");

    const stressBtn = this.root.querySelector<HTMLButtonElement>("[data-stress-btn]");
    const stressLabel = this.root.querySelector<HTMLElement>("[data-stress-label]");
    if (stressBtn && stressLabel && b) {
      const capped = b.fever.nextCost === null;
      stressBtn.classList.toggle("is-fever", b.fever.active);
      stressBtn.disabled = capped && !b.fever.active;
      if (b.fever.active) {
        stressLabel.textContent = `Fever 2x ${fmtDuration(b.fever.remainingSec)}`;
      } else if (capped) {
        stressLabel.textContent = `压测已满 (${b.fever.stressTestsToday}/${b.fever.maxDailyStressTests})`;
      } else {
        stressLabel.textContent = b.fever.freeAvailable ? "压测 2x (免费)" : `压测 2x (${b.fever.nextCost})`;
      }
    }

    const collectBtn = this.root.querySelector<HTMLButtonElement>("[data-collect-idle]");
    const collectLabel = this.root.querySelector<HTMLElement>("[data-collect-label]");
    const pending = b?.pendingCollect ?? 0;
    if (collectBtn && collectLabel) {
      collectBtn.disabled = pending <= 0 || this.busyAction;
      collectLabel.textContent = pending > 0 ? `收取产出 +${pending}` : "暂无离线产出";
    }

    const bBadge = this.root.querySelector<HTMLElement>("[data-build-badge]");
    if (bBadge && b) {
      const nextLocked = b.floors.find((f) => !f.unlocked);
      const canDigNext = Boolean(nextLocked && (data?.points ?? 0) >= nextLocked.discountedUnlockCost);
      const bCount = (b.prestige.canAscend ? 1 : 0) + (canDigNext ? 1 : 0);
      bBadge.hidden = bCount === 0;
      bBadge.textContent = b.prestige.canAscend ? "升" : String(bCount);
    }

    const qBadge = this.root.querySelector<HTMLElement>("[data-quest-badge]");
    if (qBadge && data && b) {
      const rem = this.getQuestClaimCounts(data).total;
      qBadge.hidden = rem === 0;
      qBadge.textContent = String(rem);
    }
    const gBadge = this.root.querySelector<HTMLElement>("[data-gacha-badge]");
    if (gBadge && b) {
      gBadge.hidden = b.gacha.tickets <= 0;
      gBadge.textContent = String(b.gacha.tickets);
    }
    const vBadge = this.root.querySelector<HTMLElement>("[data-vip-badge]");
    if (vBadge && b) {
      const vTotal = b.vipInvites + b.expeditions.readyCount;
      vBadge.hidden = vTotal <= 0;
      vBadge.textContent = String(vTotal);
    }

    this.root.querySelectorAll<HTMLButtonElement>("[data-dock]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.dock === this.activePanel);
    });
  }

  private previewFloorUpgrade(f: BunkerFloorState): {
    deltaYield: number;
    nextMult: number;
    hitsMilestone: boolean;
    nextVisualLabel: string;
  } {
    const curLv = Math.max(1, f.level);
    const nextLv = curLv + 1;
    const curMult = f.milestoneMult ?? floorMilestoneMultiplier(curLv);
    const nextMult = floorMilestoneMultiplier(nextLv);
    const hitsMilestone = nextMult > curMult;
    const curBase = curLv * f.yieldPerLevel * curMult;
    const nextBase = nextLv * f.yieldPerLevel * nextMult;
    const bonusRatio = curBase > 0 ? Math.max(1, f.effectiveYield / curBase) : 1;
    const nextEff = Math.max(f.effectiveYield + 1, Math.round(nextBase * bonusRatio));
    const curTier = getFloorVisualTier(f.id, curLv);
    const nextTier = getFloorVisualTier(f.id, nextLv);
    const nextVisualLabel = nextTier > curTier && f.id !== "surface" ? getVisualTierLabel(nextTier) : "";
    return { deltaYield: nextEff - f.effectiveYield, nextMult, hitsMilestone, nextVisualLabel };
  }

  private renderInspector(): void {
    const el = this.root.querySelector<HTMLElement>("[data-floor-inspector]")!;
    if (!this.selectedFloor || !this.appData) {
      el.hidden = true;
      return;
    }
    const floor = this.appData.bunker.floors.find((f) => f.id === this.selectedFloor);
    if (!floor) {
      el.hidden = true;
      return;
    }

    if (this.closeInspectorTimer) {
      window.clearTimeout(this.closeInspectorTimer);
      this.closeInspectorTimer = 0;
    }
    el.classList.remove("is-closing");
    el.hidden = false;
    const pts = this.appData.points;
    const canUnlock = !floor.unlocked && pts >= floor.discountedUnlockCost && !this.busyAction;
    const canUpgrade = floor.unlocked && floor.nextUpgradeCost !== null && pts >= floor.nextUpgradeCost && !this.busyAction;
    const ownedChips = this.appData.bunker.chips.filter((c) => c.owned);
    const assignedCrew = this.appData.bunker.crew.filter((c) => c.assignedFloor === floor.id);

    const chipSlotsHtml =
      floor.unlocked && floor.id !== "surface"
        ? `<div class="slot-pills">
            ${Array.from({ length: floor.chipSlots }, (_, slotIdx) => {
              const curId = floor.equippedChipIds[slotIdx] || "";
              return `<select class="slot-select" data-insp-chip="${floor.id}:${slotIdx}" aria-label="芯片槽 ${slotIdx + 1}">
                <option value="">芯片槽 ${slotIdx + 1}（空）</option>
                ${ownedChips
                  .map(
                    (c) => `<option value="${c.id}" ${c.id === curId ? "selected" : ""}>[${c.rarity}] ${esc(c.name)} Lv.${c.level}</option>`,
                  )
                  .join("")}
              </select>`;
            }).join("")}
          </div>`
        : "";

    const crewPillsHtml =
      floor.unlocked && floor.id !== "surface"
        ? `<div class="slot-pills">
            <span class="slot-chip ${assignedCrew.length > 0 ? "is-filled" : ""}">工位 ${assignedCrew.length}/${floor.crewSlots}</span>
            ${assignedCrew.map((c) => `<span class="slot-chip is-filled">${esc(c.name)} ${c.stars}星</span>`).join("")}
          </div>`
        : "";

    const visualTier = getFloorVisualTier(floor.id, floor.level);
    const nextVisual = floor.unlocked ? getNextVisualTierInfo(floor.id, floor.level) : null;
    const tierTrackHtml =
      floor.id !== "surface"
        ? `<div class="tier-track">
            <span class="tier-step ${visualTier >= 1 ? "is-reached" : ""}${this.justEvolvedTier && visualTier === 1 ? " is-just-reached" : ""}">T1 初创</span>
            <span class="tier-step ${visualTier >= 2 ? "is-reached" : ""}${this.justEvolvedTier && visualTier === 2 ? " is-just-reached" : ""}">T2 进阶</span>
            <span class="tier-step ${visualTier >= 3 ? "is-reached" : ""}${this.justEvolvedTier && visualTier === 3 ? " is-just-reached" : ""}">T3 殿堂</span>
          </div>`
        : "";

    el.innerHTML = `
      <div class="inspector-head">
        <div>
          <span class="floor-code">${esc(floor.code)} ${floor.unlocked ? `Lv.${floor.level}/${floor.maxLevel}` : "未开挖"}</span>
          ${floor.unlocked && floor.id !== "surface" ? `<span class="tier-pill is-t${visualTier}">${esc(getVisualTierLabel(visualTier))}</span>` : ""}
          <div class="inspector-title">${esc(floor.name)}</div>
        </div>
        <button type="button" class="close-btn" data-close-inspector aria-label="关闭">${uiIcon("close", 13)}</button>
      </div>

      ${tierTrackHtml}

      <div class="kv-line">
        <span>当前形态与产出</span>
        <strong>${esc(floor.tierName)} +${floor.unlocked ? floor.effectiveYield : floor.yieldPerLevel}/时</strong>
      </div>
      ${
        nextVisual
          ? `<div class="row-meta" style="margin-top:-2px;color:var(--ui-accent-gold)">
              升至 Lv.${nextVisual.targetLevel} 解锁全新 ${esc(nextVisual.label)}
            </div>`
          : floor.unlocked && floor.id !== "surface"
            ? `<div class="row-meta" style="margin-top:-2px;color:var(--ui-accent-gold)">已解锁最高阶 T3 殿堂级实景建筑</div>`
            : ""
      }
      ${
        floor.unlocked && floor.nextMilestone
          ? `<div class="row-meta" style="margin-top:-2px;color:var(--ui-accent-cyan)">
              距 Lv.${floor.nextMilestone.targetLevel} 产速 x${floor.nextMilestone.nextMult} 质变还差 ${floor.nextMilestone.levelsLeft} 级
            </div>`
          : ""
      }

      ${crewPillsHtml}
      ${chipSlotsHtml}

      ${
        floor.unlocked && floor.nextUpgradeCost !== null
          ? (() => {
              const pv = this.previewFloorUpgrade(floor);
              return `<div class="upgrade-preview-bar">
                <span>升至 Lv.${floor.level + 1} 预计增产</span>
                <div style="display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap">
                  <strong class="is-ok">+${pv.deltaYield}/时</strong>
                  ${pv.hitsMilestone ? `<span class="preview-tag is-cyan">质变 x${pv.nextMult}</span>` : ""}
                  ${pv.nextVisualLabel ? `<span class="preview-tag is-gold">解锁 ${esc(pv.nextVisualLabel)}</span>` : ""}
                </div>
              </div>`;
            })()
          : ""
      }

      ${
        !floor.unlocked
          ? `<button type="button" class="action-btn is-gold" data-do-unlock="${floor.id}" ${canUnlock ? "" : "disabled"}>
              ${uiIcon("pickaxe", 14)}
              <span>${pts >= floor.discountedUnlockCost ? `开挖 ${esc(floor.code)} (${floor.discountedUnlockCost} 积分)` : `积分不足 (需 ${floor.discountedUnlockCost})`}</span>
            </button>`
          : floor.nextUpgradeCost !== null
            ? `<button type="button" class="action-btn is-gold" data-do-upgrade="${floor.id}" ${canUpgrade ? "" : "disabled"}>
                ${uiIcon("upgrade", 14)}
                <span>${pts >= floor.nextUpgradeCost ? `升至 Lv.${floor.level + 1} (${floor.nextUpgradeCost} 积分)` : `积分不足 (需 ${floor.nextUpgradeCost})`}</span>
              </button>`
            : `<button type="button" class="action-btn is-cyan" disabled>${uiIcon("spark", 14)}<span>已达满级 Lv.${floor.maxLevel}</span></button>`
      }

      <div style="display:flex;gap:6px">
        ${floor.id === "b3" && floor.unlocked ? `<button type="button" class="action-btn is-ghost" style="flex:1" data-insp-gacha>${uiIcon("gacha", 14)}<span>扭蛋机</span></button>` : ""}
        <button type="button" class="action-btn is-ghost" style="flex:1" data-insp-crew>${uiIcon("crew", 14)}<span>调配小马</span></button>
        <button type="button" class="action-btn is-ghost" style="flex:1" data-insp-all>${uiIcon("layers", 14)}<span>蓝图</span></button>
      </div>
    `;

    el.querySelector("[data-close-inspector]")?.addEventListener("click", () => {
      this.sound.playClick();
      this.closeInspector();
    });
    el.querySelector("[data-insp-all]")?.addEventListener("click", () => {
      this.sound.playClick();
      this.openPanel("build");
    });
    el.querySelector("[data-insp-crew]")?.addEventListener("click", () => {
      this.sound.playClick();
      this.openPanel("crew");
    });
    el.querySelector("[data-insp-gacha]")?.addEventListener("click", () => {
      this.sound.playClick();
      this.openPanel("gacha");
    });
    el.querySelector<HTMLElement>("[data-do-unlock]")?.addEventListener("click", (e) => {
      void this.handleUnlock(floor.id, e.currentTarget as HTMLElement);
    });
    el.querySelector<HTMLElement>("[data-do-upgrade]")?.addEventListener("click", (e) => {
      void this.handleUpgrade(floor.id, e.currentTarget as HTMLElement);
    });
    el.querySelectorAll<HTMLSelectElement>("[data-insp-chip]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const [fid, idxStr] = sel.dataset.inspChip!.split(":");
        void this.gateway.equipChip(fid as UndergroundFloorId, Number(idxStr), sel.value).then((res) => {
          this.appData = res.data;
          this.syncCanvas();
          this.updateHud();
          this.renderInspector();
          this.showToast(res.message);
        });
      });
    });
  }

  private async handleUnlock(floorId: FloorId, anchorEl?: HTMLElement | null): Promise<void> {
    if (this.busyAction) return;
    this.busyAction = true;
    const origin = this.captureAnchorPoint(anchorEl);
    try {
      const res = await this.gateway.unlockFloor(floorId);
      this.appData = res.data;
      this.busyAction = false;
      const nextFloor = this.appData.bunker.floors.find((f) => f.id === floorId);
      if (res.ok) {
        this.triggerRowFlash(`floor:${floorId}`);
      }
      this.syncCanvas();
      this.updateHud();
      this.renderInspector();
      if (this.activePanel === "build") this.renderPanel();
      if (res.ok) {
        this.sound.playDig();
        this.canvas.focusFloor(floorId);
        this.canvas.celebrateFloor(floorId, `${floorId.toUpperCase()} 开挖完成`, "#ffd866", "dig");
        this.pulseInspectorFlash();
        const fxPt = origin ?? this.canvas.getFloorScreenCenter(floorId);
        const yGain = nextFloor?.effectiveYield ?? nextFloor?.yieldPerLevel ?? 0;
        spawnFloatingDelta(this.root, fxPt, `掘通 ${nextFloor?.code ?? floorId.toUpperCase()}  +${yGain}/时`, "gold");
        spawnFlyingOrbs(this.root, fxPt, "[data-stat-yield]", 7, "gold");
        showEvolutionRibbon(
          this.root,
          "新层掘通",
          `${nextFloor?.code ?? floorId.toUpperCase()} ${nextFloor?.name ?? ""}`.trim(),
          yGain > 0 ? `时产新增 +${yGain}/时` : "",
          "gold",
        );
      } else {
        this.showToast(res.message);
      }
    } finally {
      if (this.busyAction) {
        this.busyAction = false;
        this.renderInspector();
        if (this.activePanel === "build") this.renderPanel();
      }
    }
  }

  private async handleUpgrade(floorId: FloorId, anchorEl?: HTMLElement | null): Promise<void> {
    if (this.busyAction) return;
    this.busyAction = true;
    const origin = this.captureAnchorPoint(anchorEl);
    const prevFloor = this.appData?.bunker.floors.find((f) => f.id === floorId);
    const prevLevel = prevFloor?.level ?? 1;
    const prevYield = prevFloor?.effectiveYield ?? 0;
    const prevTier = prevFloor ? getFloorVisualTier(floorId, prevFloor.level) : 1;
    try {
      const res = await this.gateway.upgradeFloor(floorId);
      this.appData = res.data;
      this.busyAction = false;
      const nextFloor = this.appData.bunker.floors.find((f) => f.id === floorId);
      const nextLevel = nextFloor?.level ?? prevLevel + 1;
      const nextYield = nextFloor?.effectiveYield ?? prevYield;
      const yieldDelta = Math.max(0, nextYield - prevYield);
      const nextTier = nextFloor ? getFloorVisualTier(floorId, nextFloor.level) : prevTier;
      const evolved = nextTier > prevTier;
      const hitMilestone = Boolean(res.hitMilestone);
      if (res.ok) {
        this.justEvolvedTier = evolved;
        this.triggerRowFlash(`floor:${floorId}`);
      }
      this.syncCanvas();
      this.updateHud();
      this.renderInspector();
      if (this.activePanel === "build") this.renderPanel();
      if (res.ok) {
        if (evolved || hitMilestone) this.sound.playEvolution();
        else this.sound.playUpgrade();
        const label = evolved
          ? `建筑进化 ${getVisualTierLabel(nextTier)}`
          : hitMilestone
            ? "质变产速跃迁"
            : `Lv.${nextLevel} 升级完成`;
        const intensity = evolved ? "evolution" : hitMilestone ? "milestone" : "normal";
        this.canvas.celebrateFloor(floorId, label, evolved || hitMilestone ? "#ffd866" : "#5ce6ff", intensity);
        this.pulseInspectorFlash();
        const fxPt = origin ?? this.canvas.getFloorScreenCenter(floorId);
        const fxTone = evolved || hitMilestone ? "gold" : "cyan";
        const deltaText = `Lv.${prevLevel} -> Lv.${nextLevel}${yieldDelta > 0 ? `  +${yieldDelta}/时` : ""}`;
        spawnFloatingDelta(this.root, fxPt, deltaText, fxTone);
        spawnFlyingOrbs(this.root, fxPt, "[data-stat-yield]", evolved || hitMilestone ? 9 : 5, fxTone);
        let showedRibbon = false;
        if (evolved) {
          showedRibbon = true;
          showEvolutionRibbon(
            this.root,
            `${nextFloor?.code ?? floorId.toUpperCase()} 建筑进化`,
            `${getVisualTierLabel(nextTier)} 实景解锁`,
            yieldDelta > 0 ? `时产 +${yieldDelta}/时` : `Lv.${nextLevel}`,
            "gold",
          );
        } else if (hitMilestone) {
          showedRibbon = true;
          showEvolutionRibbon(
            this.root,
            `${nextFloor?.code ?? floorId.toUpperCase()} 质变跃迁`,
            `Lv.${nextLevel} 产速 x${nextFloor?.milestoneMult ?? 2}`,
            `当前时产 +${nextYield}/时`,
            "cyan",
          );
        }
        if (!showedRibbon) this.showToast(res.message);
      } else {
        this.showToast(res.message);
      }
    } finally {
      if (this.busyAction) {
        this.busyAction = false;
        this.renderInspector();
        if (this.activePanel === "build") this.renderPanel();
      }
    }
  }

  private getQuestClaimCounts(data: BunkerAppData): { daily: number; season: number; achievements: number; total: number } {
    const b = data.bunker;
    const daily = data.quests.find((q) => q.key === "checkin")?.done ? 0 : 1;
    const season = b.season.rewards.filter((r) => r.claimable && !r.claimed).length;
    const achievements = b.achievements.list.filter((a) => a.claimable && !a.claimed).length;
    return { daily, season, achievements, total: daily + season + achievements };
  }

  private openPanel(panel: ActivePanel): void {
    if (this.closeModalTimer) {
      window.clearTimeout(this.closeModalTimer);
      this.closeModalTimer = 0;
    }
    if (panel === "quests" && this.appData) {
      const qc = this.getQuestClaimCounts(this.appData);
      const currentHasClaimable =
        (this.questTab === "daily" && qc.daily > 0) ||
        (this.questTab === "season" && qc.season > 0) ||
        (this.questTab === "achievements" && qc.achievements > 0);
      if (!currentHasClaimable && qc.total > 0) {
        this.questTab = qc.daily > 0 ? "daily" : qc.season > 0 ? "season" : "achievements";
      }
    }
    const backdrop = this.root.querySelector<HTMLElement>("[data-modal-backdrop]")!;
    backdrop.classList.remove("is-closing");
    this.activePanel = panel;
    backdrop.hidden = panel === "none";
    this.renderPanel();
    this.updateHud();
  }

  private closePanel(): void {
    const backdrop = this.root.querySelector<HTMLElement>("[data-modal-backdrop]")!;
    if (this.activePanel === "none" && backdrop.hidden) return;
    this.activePanel = "none";
    this.lastPaneKey = "";
    this.updateHud();
    if (backdrop.hidden) return;
    backdrop.classList.add("is-closing");
    if (this.closeModalTimer) window.clearTimeout(this.closeModalTimer);
    this.closeModalTimer = window.setTimeout(() => {
      backdrop.hidden = true;
      backdrop.classList.remove("is-closing");
      this.closeModalTimer = 0;
    }, 160);
  }

  private currentPaneKey(): string {
    if (this.activePanel === "build") return `build:${this.buildTab}`;
    if (this.activePanel === "crew") return `crew:${this.crewTab}`;
    if (this.activePanel === "ranking") return `ranking:${this.rankTab}`;
    if (this.activePanel === "quests") return `quests:${this.questTab}`;
    if (this.activePanel === "codex") return `codex:${this.codexTab}`;
    return this.activePanel;
  }

  private renderPanel(): void {
    const titleEl = this.root.querySelector<HTMLElement>("[data-modal-title]")!;
    const bodyEl = this.root.querySelector<HTMLElement>("[data-modal-body]")!;
    const data = this.appData;
    if (!data) return;

    const paneKey = this.currentPaneKey();
    const paneChanged = paneKey !== this.lastPaneKey;
    const prevScroll = paneChanged ? 0 : bodyEl.scrollTop;

    if (this.activePanel === "build") {
      this.renderBuildPanel(titleEl, bodyEl, data);
    } else if (this.activePanel === "crew") {
      this.renderCrewPanel(titleEl, bodyEl, data);
    } else if (this.activePanel === "gacha") {
      this.renderGachaPanel(titleEl, bodyEl, data);
    } else if (this.activePanel === "ranking") {
      this.renderRankingPanel(titleEl, bodyEl, data);
    } else if (this.activePanel === "quests") {
      this.renderQuestsPanel(titleEl, bodyEl, data);
    } else if (this.activePanel === "codex") {
      this.renderCodexPanel(titleEl, bodyEl, data);
    }

    if (paneChanged) {
      this.lastPaneKey = paneKey;
      const startIdx = this.activePanel === "gacha" ? 0 : 1;
      Array.from(bodyEl.children).forEach((child, idx) => {
        if (idx >= startIdx) child.classList.add("modal-pane-enter");
      });
    } else if (prevScroll > 0) {
      bodyEl.scrollTop = prevScroll;
    }

    hydrateSpringSegments(bodyEl);
    bindKineticRings(bodyEl);
    bindMagneticWaffles(bodyEl);
    bindWaterfallCharts(bodyEl);
    bindMilestoneRails(bodyEl);
  }

  private renderBuildPanel(titleEl: HTMLElement, bodyEl: HTMLElement, data: BunkerAppData): void {
    titleEl.innerHTML = `${uiIcon("pickaxe", 16)}<span>地堡蓝图、炼丹工坊与纪元飞升</span>`;
    const pr = data.bunker.prestige;
    const fv = data.bunker.fever;
    const al = data.bunker.alchemy;
    const pPct = Math.min(100, Math.round((data.bunker.prosperity / Math.max(1, pr.reqProsperity)) * 100));

    bodyEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div class="spring-seg" data-spring-seg="build">
          <div class="spring-seg-thumb"></div>
          <button type="button" class="spring-seg-btn" data-active="${this.buildTab === "floors"}" data-btab="floors">${uiIcon("layers", 13)}<span>楼层 B1~B10</span></button>
          <button type="button" class="spring-seg-btn" data-active="${this.buildTab === "tech"}" data-btab="tech">${uiIcon("flask", 13)}<span>科技树</span></button>
          <button type="button" class="spring-seg-btn" data-active="${this.buildTab === "alchemy"}" data-btab="alchemy">${uiIcon("flame", 13)}<span>炼丹炉 (${al.discoveredCount}/${al.totalRecipes})</span></button>
          <button type="button" class="spring-seg-btn" data-active="${this.buildTab === "prestige"}" data-btab="prestige">${uiIcon("spark", 13)}<span>纪元飞升 (${pr.starCores})</span></button>
        </div>
        <span style="font-size:var(--fs-sm);color:var(--ui-accent-gold);font-weight:600">可用 ${data.points} ${esc(data.pointsLabel)}</span>
      </div>
      ${
        this.buildTab === "floors"
          ? `<div class="grouped-list" style="margin-bottom:8px">
              <div class="grouped-row ${fv.active ? "is-highlight" : ""}">
                <div>
                  <div class="row-title">
                    <span class="floor-code">${fv.active ? "2x Fever 暴走中" : "极限压力测试"}</span>
                    <span>${fv.active ? `剩余 ${fmtDuration(fv.remainingSec)} 全堡产速与事件奖励翻倍` : "主动拉闸涌现 429 过载与爬虫危机，立即激活 10 分钟 2x Fever"}</span>
                  </div>
                  <div class="row-meta">不在线零惩罚；今日已拉闸 ${fv.stressTestsToday}/${fv.maxDailyStressTests} 次，每次 +15 积分与 +25 赛季经验${data.bunker.nightOwlActive ? "  当前深夜修仙补贴 +15% 生效中" : ""}</div>
                </div>
                <button type="button" class="action-btn is-gold" data-modal-stress ${fv.nextCost === null || (!fv.freeAvailable && data.points < fv.nextCost) ? "disabled" : ""}>
                  ${uiIcon("flame", 14)}<span>${fv.nextCost === null ? "今日已满" : fv.freeAvailable ? "免费拉闸 2x" : `拉闸 (${fv.nextCost})`}</span>
                </button>
              </div>
            </div>
            <div class="grouped-list">
              ${data.bunker.floors
                .map((f) => {
                  const btnHtml = !f.unlocked
                    ? `<button type="button" class="action-btn is-gold" data-m-unlock="${f.id}" ${data.points >= f.discountedUnlockCost ? "" : "disabled"}>开挖 ${f.discountedUnlockCost}</button>`
                    : f.nextUpgradeCost !== null
                      ? `<button type="button" class="action-btn is-gold" data-m-upgrade="${f.id}" ${data.points >= f.nextUpgradeCost ? "" : "disabled"}>升 Lv.${f.level + 1} (${f.nextUpgradeCost})</button>`
                      : `<span style="font-size:var(--fs-sm);color:var(--ui-accent-cyan);font-weight:500">满级 Lv.${f.maxLevel}</span>`;
                  const msHint = f.unlocked && f.nextMilestone ? `  距 Lv.${f.nextMilestone.targetLevel} 质变 x${f.nextMilestone.nextMult} 差 ${f.nextMilestone.levelsLeft} 级` : "";
                  const vt = getFloorVisualTier(f.id, f.level);
                  const nextVt = f.unlocked && f.id !== "surface" ? getNextVisualTierInfo(f.id, f.level) : null;
                  const vtTag = f.unlocked && f.id !== "surface" ? `<span class="tier-pill is-t${vt}">${esc(getVisualTierLabel(vt))}</span>` : "";
                  const vtHint = nextVt ? `  Lv.${nextVt.targetLevel} 解锁${nextVt.label}` : "";
                  const pvHtml = f.unlocked && f.nextUpgradeCost !== null
                    ? (() => {
                        const pv = this.previewFloorUpgrade(f);
                        const major = pv.hitsMilestone || Boolean(pv.nextVisualLabel);
                        const extraTag = pv.hitsMilestone
                          ? ` x${pv.nextMult}质变`
                          : pv.nextVisualLabel
                            ? ` ${pv.nextVisualLabel}`
                            : "";
                        return `<span class="preview-inline${major ? " is-major" : ""}">下级 +${pv.deltaYield}/时${esc(extraTag)}</span>`;
                      })()
                    : "";
                  return `
                    <div class="grouped-row${this.lastFlashKey === `floor:${f.id}` ? " is-just-upgraded" : ""}" data-flash-key="floor:${f.id}">
                      <div style="cursor:pointer" data-m-focus="${f.id}">
                        <div class="row-title">
                          <span class="floor-code">${esc(f.code)}</span>
                          <span>${esc(f.name)}</span>
                          ${vtTag}
                          <span style="font-size:var(--fs-sm);color:var(--ui-text-secondary)">${f.unlocked ? `Lv.${f.level}/${f.maxLevel} ${esc(f.tierName)}` : "未开挖"}</span>
                        </div>
                        <div class="row-meta">产出 +${f.unlocked ? f.effectiveYield : f.yieldPerLevel}/时${pvHtml}${f.id !== "surface" && f.unlocked ? `  工位 ${f.assignedCrewIds.length}/${f.crewSlots}  芯片 ${f.equippedChipIds.length}/${f.chipSlots}` : ""}${msHint}${vtHint}</div>
                      </div>
                      <div>${btnHtml}</div>
                    </div>`;
                })
                .join("")}
            </div>`
          : this.buildTab === "tech"
            ? `<div class="grouped-list">
                ${data.bunker.tech
                  .map((t) => {
                    const btn = t.nextCost !== null
                      ? `<button type="button" class="action-btn is-gold" data-tech-up="${t.id}" ${data.points >= t.nextCost ? "" : "disabled"}>研发 (${t.nextCost})</button>`
                      : `<span style="font-size:var(--fs-sm);color:var(--ui-accent-cyan);font-weight:500">满级 Lv.${t.maxLevel}</span>`;
                    return `
                      <div class="grouped-row${this.lastFlashKey === `tech:${t.id}` ? " is-just-upgraded" : ""}" data-flash-key="tech:${t.id}">
                        <div>
                          <div class="row-title">
                            <span>${esc(t.name)}</span>
                            <span class="floor-code">Lv.${t.level}/${t.maxLevel}</span>
                          </div>
                          <div class="row-meta">${esc(t.desc)}  当前：${esc(t.currentEffect)}</div>
                        </div>
                        <div>${btn}</div>
                      </div>`;
                  })
                  .join("")}
              </div>`
            : this.buildTab === "alchemy"
              ? `<div class="alchemy-stage${this.lastFlashKey === "alchemy:furnace" ? " is-just-upgraded" : ""}">
                  <div class="alchemy-top">
                    <div class="alchemy-crucible ${this.alchemyBrewing ? "is-brewing" : ""} ${this.lastAlchemyResult?.isOom ? "is-oom" : ""}">
                      ${uiIcon("flame", 30)}
                    </div>
                    <div style="flex:1;min-width:0">
                      <div class="row-title" style="flex-wrap:wrap">
                        <span class="floor-code">B6 琥珀调参炼丹炉</span>
                        <span style="font-size:var(--fs-sm);color:var(--ui-accent-gold)">今日 ${al.brewsToday}/${al.maxDailyBrews} 炉</span>
                        <span style="font-size:11px;color:var(--ui-state-ok)">每解锁 1 种新丹药永久 +2% 产速</span>
                      </div>
                      <div class="row-meta" style="margin-top:4px">
                        ${al.activeBuffPct > 0 ? `炼丹炉增益生效中：全堡产速 +${al.activeBuffPct}%` : "拨动下方三组超参旋钮组合开炉炼丹，探索 8 种稀有权重金丹与爆笑废丹图鉴"}
                      </div>
                    </div>
                    <button type="button" class="action-btn is-gold" data-do-brew ${this.alchemyBrewing || al.brewsToday >= al.maxDailyBrews || (!al.freeAvailable && data.points < al.nextCost) ? "disabled" : ""}>
                      ${uiIcon("flame", 14)}<span>${this.alchemyBrewing ? "炉火蓄力中" : al.brewsToday >= al.maxDailyBrews ? "今日已满" : al.freeAvailable ? "免费开炉" : `开炉 (${al.nextCost})`}</span>
                    </button>
                  </div>

                  <div class="alchemy-knobs">
                    <div class="alchemy-knob-group">
                      <span class="alchemy-knob-lbl">采样温度 (0.2 / 0.7 / 1.2)</span>
                      <div class="alchemy-pill-row">
                        <button type="button" class="alchemy-pill ${this.alchemyParams.temp === "strict" ? "is-selected" : ""}" data-alch-set="temp:strict">严谨</button>
                        <button type="button" class="alchemy-pill ${this.alchemyParams.temp === "balanced" ? "is-selected" : ""}" data-alch-set="temp:balanced">均衡</button>
                        <button type="button" class="alchemy-pill ${this.alchemyParams.temp === "wild" ? "is-selected" : ""}" data-alch-set="temp:wild">狂野</button>
                      </div>
                    </div>
                    <div class="alchemy-knob-group">
                      <span class="alchemy-knob-lbl">上下文窗口 Context</span>
                      <div class="alchemy-pill-row">
                        <button type="button" class="alchemy-pill ${this.alchemyParams.context === "32k" ? "is-selected" : ""}" data-alch-set="context:32k">32K</button>
                        <button type="button" class="alchemy-pill ${this.alchemyParams.context === "128k" ? "is-selected" : ""}" data-alch-set="context:128k">128K</button>
                        <button type="button" class="alchemy-pill ${this.alchemyParams.context === "2m" ? "is-selected" : ""}" data-alch-set="context:2m">2M</button>
                      </div>
                    </div>
                    <div class="alchemy-knob-group">
                      <span class="alchemy-knob-lbl">并发批次 Batch</span>
                      <div class="alchemy-pill-row">
                        <button type="button" class="alchemy-pill ${this.alchemyParams.batch === "steady" ? "is-selected" : ""}" data-alch-set="batch:steady">稳健</button>
                        <button type="button" class="alchemy-pill ${this.alchemyParams.batch === "overclock" ? "is-selected" : ""}" data-alch-set="batch:overclock">超频</button>
                      </div>
                    </div>
                  </div>

                  ${
                    this.lastAlchemyResult
                      ? `<div class="alchemy-result-card">
                          <span style="font-size:12px;color:${this.lastAlchemyResult.isOom ? "#ffad8c" : "#ffe6a3"};font-weight:600">${esc(this.lastAlchemyResult.message)}</span>
                          <span class="floor-code">${this.lastAlchemyResult.isOom ? "炸炉图鉴" : "出丹完成"}</span>
                        </div>`
                      : ""
                  }
                </div>
                <div class="grouped-list">
                  ${al.recipes
                    .map(
                      (rc) => `
                      <div class="grouped-row">
                        <div>
                          <div class="row-title">
                            <span class="rarity-tag rarity-${rc.rarity}">${rc.rarity}</span>
                            <span>${rc.discovered ? esc(rc.name) : "未知神秘丹方"}</span>
                            <span style="font-size:11px;color:${rc.discovered ? "var(--ui-state-ok)" : "var(--ui-text-secondary)"}">${rc.discovered ? `已炼出 ${rc.count} 次 (+2% 永久)` : "待开炉解锁"}</span>
                          </div>
                          <div class="row-meta">${rc.discovered ? `${esc(rc.flavor)}  效果：${esc(rc.summary)}` : "尝试切换不同温度与上下文组合探索此丹方"}</div>
                        </div>
                      </div>`,
                    )
                    .join("")}
                </div>`
            : `<div class="hairline-ledger">
                <div class="hairline-ledger-cell">
                  <span class="hairline-ledger-lbl">当前纪元</span>
                  <span class="hairline-ledger-val is-gold">${esc(pr.eraTitle)}</span>
                </div>
                <div class="hairline-ledger-cell">
                  <span class="hairline-ledger-lbl">星核常驻增幅</span>
                  <span class="hairline-ledger-val is-cyan">${pr.starCores} 枚 (+${pr.starCoreBonusPct}%)</span>
                </div>
                <div class="hairline-ledger-cell">
                  <span class="hairline-ledger-lbl">飞升门槛进度</span>
                  <span class="hairline-ledger-val">${data.bunker.prosperity}/${pr.reqProsperity} (${pPct}%)</span>
                </div>
              </div>
              <div class="grouped-list">
                <div class="grouped-row is-highlight">
                  <div style="flex:1;min-width:0">
                    <div class="row-title">
                      <span class="floor-code">纪元跃迁</span>
                      <span>${pr.canAscend ? `立即飞升可得 +${pr.ascendRewardCores} 枚星核与 +150 赛季经验` : `繁荣度达 ${pr.reqProsperity} 或开挖至 B${pr.reqUnderground} 解锁`}</span>
                    </div>
                    <div class="row-meta" style="margin-top:4px">
                      永久保留全部小马与星级、芯片、AI 天团图鉴、科技树、成就与勋章；仅重挖楼层并永久提升单层等级上限 +5 级
                    </div>
                    <div class="hairline-bar" style="margin-top:8px"><div class="hairline-fill" style="width:${pPct}%"></div></div>
                  </div>
                  <button type="button" class="action-btn is-gold" data-do-ascend ${pr.canAscend ? "" : "disabled"}>
                    ${pr.canAscend ? `飞升 +${pr.ascendRewardCores} 星核` : "未达门槛"}
                  </button>
                </div>
                ${pr.relics
                  .map((r) => {
                    const btn = r.nextCost !== null
                      ? `<button type="button" class="action-btn is-cyan" data-relic-up="${r.id}" ${pr.starCores >= r.nextCost ? "" : "disabled"}>强化 (${r.nextCost} 星核)</button>`
                      : `<span style="font-size:var(--fs-sm);color:var(--ui-accent-gold);font-weight:600">满级 Lv.${r.maxLevel}</span>`;
                    return `
                      <div class="grouped-row${this.lastFlashKey === `relic:${r.id}` ? " is-just-upgraded" : ""}" data-flash-key="relic:${r.id}">
                        <div>
                          <div class="row-title">
                            <span>${esc(r.name)}</span>
                            <span class="floor-code">Lv.${r.level}/${r.maxLevel}</span>
                          </div>
                          <div class="row-meta">${esc(r.desc)}  当前：${esc(r.currentEffect)}</div>
                        </div>
                        <div>${btn}</div>
                      </div>`;
                  })
                  .join("")}
              </div>`
      }
    `;

    bodyEl.querySelectorAll<HTMLButtonElement>("[data-btab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.sound.playTabSwitch();
        this.buildTab = btn.dataset.btab as BuildTab;
        this.renderPanel();
      });
    });
    bodyEl.querySelector<HTMLElement>("[data-modal-stress]")?.addEventListener("click", (e) => {
      void this.handleStartStressTest(e.currentTarget as HTMLElement);
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-alch-set]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [field, val] = btn.dataset.alchSet!.split(":");
        if (field === "temp" || field === "context" || field === "batch") {
          this.sound.playClick();
          this.alchemyParams[field] = val;
          this.renderPanel();
        }
      });
    });
    bodyEl.querySelector<HTMLElement>("[data-do-brew]")?.addEventListener("click", (e) => {
      if (this.alchemyBrewing) return;
      const origin = this.captureAnchorPoint(e.currentTarget as HTMLElement);
      this.alchemyBrewing = true;
      this.sound.playClick();
      this.renderPanel();
      void this.gateway.brewAlchemy(this.alchemyParams).then((res) => {
        window.setTimeout(() => {
          this.alchemyBrewing = false;
          this.appData = res.data;
          if (res.ok) {
            this.lastAlchemyResult = { message: res.message, isOom: Boolean(res.isOom) };
            this.sound.playAlchemy();
            this.triggerRowFlash("alchemy:furnace");
            if (res.isOom) this.canvas.celebrateFloor("b2", "显存炸炉焦香四溢", "#ff9e5c", "normal");
            spawnFloatingDelta(this.root, origin, res.isOom ? "炼出废丹图鉴" : "开炉成丹成功", res.isOom ? "cyan" : "gold");
            spawnFlyingOrbs(this.root, origin, "[data-hud-points]", 6, res.isOom ? "cyan" : "gold");
          }
          this.syncCanvas();
          this.updateHud();
          this.renderPanel();
          this.showToast(res.message);
        }, 360);
      });
    });
    bodyEl.querySelectorAll<HTMLElement>("[data-m-focus]").forEach((el) => {
      el.addEventListener("click", () => {
        this.sound.playClick();
        const fid = el.dataset.mFocus as FloorId;
        this.closePanel();
        this.canvas.focusFloor(fid);
        this.selectedFloor = fid;
        this.renderInspector();
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-m-unlock]").forEach((btn) => {
      btn.addEventListener("click", () => void this.handleUnlock(btn.dataset.mUnlock as FloorId, btn));
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-m-upgrade]").forEach((btn) => {
      btn.addEventListener("click", () => void this.handleUpgrade(btn.dataset.mUpgrade as FloorId, btn));
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-tech-up]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tid = btn.dataset.techUp!;
        const origin = this.captureAnchorPoint(btn);
        void this.gateway.upgradeTech(tid).then((res) => {
          this.appData = res.data;
          if (res.ok) {
            this.sound.playUpgrade();
            this.triggerRowFlash(`tech:${tid}`);
            const tObj = this.appData.bunker.tech.find((x) => x.id === tid);
            spawnFloatingDelta(this.root, origin, `${tObj?.name ?? "科技"} Lv.${tObj?.level ?? ""}`.trim(), "cyan");
            spawnFlyingOrbs(this.root, origin, "[data-stat-yield]", 5, "cyan");
          }
          this.syncCanvas();
          this.updateHud();
          this.renderPanel();
          this.showToast(res.message);
        });
      });
    });
    bodyEl.querySelector<HTMLElement>("[data-do-ascend]")?.addEventListener("click", (e) => {
      const origin = this.captureAnchorPoint(e.currentTarget as HTMLElement);
      void this.gateway.ascendBunker().then((res) => {
        this.appData = res.data;
        if (res.ok) {
          this.sound.playEvolution();
          this.canvas.celebrateFloor("b1", "算力飞升 新纪元开启", "#ffd866", "evolution");
          spawnFlyingOrbs(this.root, origin, "[data-stat-yield]", 11, "gold");
          showEvolutionRibbon(
            this.root,
            "纪元飞升",
            `踏入 ${this.appData.bunker.prestige.eraTitle}`,
            `星核 ${this.appData.bunker.prestige.starCores} 枚  单层上限 +5`,
            "gold",
          );
        }
        this.syncCanvas();
        this.updateHud();
        this.renderInspector();
        this.renderPanel();
        if (!res.ok) this.showToast(res.message);
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-relic-up]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const rid = btn.dataset.relicUp!;
        const origin = this.captureAnchorPoint(btn);
        void this.gateway.upgradeRelic(rid).then((res) => {
          this.appData = res.data;
          if (res.ok) {
            this.sound.playUpgrade();
            this.triggerRowFlash(`relic:${rid}`);
            const rObj = this.appData.bunker.prestige.relics.find((x) => x.id === rid);
            spawnFloatingDelta(this.root, origin, `${rObj?.name ?? "圣物"} Lv.${rObj?.level ?? ""}`.trim(), "cyan");
            spawnFlyingOrbs(this.root, origin, "[data-stat-yield]", 6, "cyan");
          }
          this.syncCanvas();
          this.updateHud();
          this.renderPanel();
          this.showToast(res.message);
        });
      });
    });
  }

  private renderCrewPanel(titleEl: HTMLElement, bodyEl: HTMLElement, data: BunkerAppData): void {
    titleEl.innerHTML = `${uiIcon("crew", 16)}<span>马团搭档羁绊、AI 天团驻场与远征</span>`;
    const unlockedFloors = data.bunker.floors.filter((f) => f.unlocked && f.id !== "surface");
    const advObj = data.bunker.vips.find((v) => v.id === data.bunker.advisorVipId);
    const activeBuff = advObj ? `B1 首席顾问：${advObj.name}` : data.bunker.activeVipBuffPct > 0 ? `生效中：+${data.bunker.activeVipBuffPct}%` : "可签约 AI 顾问";
    const exp = data.bunker.expeditions;
    const idleCrew = data.bunker.crew.filter((c) => c.owned && !c.onExpedition);
    const activeSynCount = data.bunker.synergies.filter((s) => s.active).length;

    bodyEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div class="spring-seg" data-spring-seg="crew">
          <div class="spring-seg-thumb"></div>
          <button type="button" class="spring-seg-btn" data-active="${this.crewTab === "roster"}" data-ctab="roster">${uiIcon("crew", 13)}<span>小马 (${data.bunker.codex.crewCollected}/${data.bunker.codex.crewTotal})</span></button>
          <button type="button" class="spring-seg-btn" data-active="${this.crewTab === "synergies"}" data-ctab="synergies">${uiIcon("heart", 13)}<span>羁绊 (${activeSynCount}/${data.bunker.synergies.length})</span></button>
          <button type="button" class="spring-seg-btn" data-active="${this.crewTab === "vips"}" data-ctab="vips">${uiIcon("spark", 13)}<span>AI 天团 (${data.bunker.vipInvites})</span></button>
          <button type="button" class="spring-seg-btn" data-active="${this.crewTab === "expeditions"}" data-ctab="expeditions">${uiIcon("pickaxe", 13)}<span>远征 (${exp.active.length}/${exp.maxSlots})</span></button>
        </div>
        <span style="font-size:var(--fs-sm);color:var(--ui-accent-cyan)">${esc(activeBuff)}</span>
      </div>
      ${
        this.crewTab === "roster"
          ? `<div class="grouped-list">
              ${data.bunker.crew
                .map((c) => {
                  const controls = !c.owned
                    ? `<button type="button" class="action-btn is-gold" data-crew-recruit="${c.id}" ${data.points >= c.recruitCost ? "" : "disabled"}>招募 (${c.recruitCost})</button>`
                    : `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end">
                        <select class="slot-select" data-crew-assign="${c.id}" aria-label="指派 ${esc(c.name)}">
                          <option value="">自由巡逻</option>
                          ${unlockedFloors
                            .map((f) => `<option value="${f.id}" ${c.assignedFloor === f.id ? "selected" : ""}>${esc(f.code)} ${f.id === c.specialtyFloor || c.id === "star_admiral" ? "(专精)" : ""}</option>`)
                            .join("")}
                        </select>
                        ${
                          c.nextStarShards !== null
                            ? `<button type="button" class="action-btn is-ghost" style="height:28px;padding:0 8px;font-size:11px" data-crew-star="${c.id}" ${c.shards >= c.nextStarShards ? "" : "disabled"}>升星 ${c.shards}/${c.nextStarShards}</button>`
                            : `<span style="font-size:11px;color:var(--ui-accent-gold);display:inline-flex;align-items:center;gap:3px">${uiIcon("star", 11)}<span>满星 5</span></span>`
                        }
                      </div>`;
                  return `
                    <div class="grouped-row ${c.resonating ? "is-highlight" : ""}${this.lastFlashKey === `crew:${c.id}` ? " is-just-upgraded" : ""}" data-flash-key="crew:${c.id}">
                      <div>
                        <div class="row-title">
                          <span class="rarity-tag rarity-${c.rarity}">${c.rarity}</span>
                          <span>${esc(c.name)}</span>
                          <span style="font-size:var(--fs-sm);color:var(--ui-accent-gold);display:inline-flex;align-items:center;gap:3px">${c.owned ? `${uiIcon("star", 11)}<span>${c.stars}</span>` : "未招募"}</span>
                          ${c.onExpedition ? `<span class="floor-code">远征中</span>` : ""}
                        </div>
                        <div class="row-meta">${esc(c.role)}  专精 ${c.specialtyFloor.toUpperCase()}  ${esc(c.trait)}  ${c.owned ? `当前加成 +${c.powerPct}%${c.resonating ? " (岗位共鸣)" : ""}` : `专精基础 +${c.specialtyBonus}%`}</div>
                      </div>
                      <div>${controls}</div>
                    </div>`;
                })
                .join("")}
            </div>`
          : this.crewTab === "synergies"
            ? `<div class="kv-line" style="border-top:0;padding-top:0">
                <span>楼层升至 Lv.3 解锁第 2 工位后，将最佳搭档指派到同一层即可激活专属共鸣与场景对话气泡</span>
                <strong>已激活 ${activeSynCount}/${data.bunker.synergies.length}</strong>
              </div>
              <div class="grouped-list">
                ${data.bunker.synergies
                  .map(
                    (syn) => `
                    <div class="grouped-row ${syn.active ? "is-highlight" : ""}">
                      <div>
                        <div class="row-title">
                          <span class="floor-code">${esc(syn.name)}</span>
                          <span>${esc(syn.crewNames[0])} + ${esc(syn.crewNames[1])}</span>
                        </div>
                        <div class="row-meta">${esc(syn.desc)}</div>
                        <div class="row-meta" style="color:var(--ui-accent-cyan)">互动台词：「${esc(syn.banter[0])}」「${esc(syn.banter[1])}」</div>
                      </div>
                      <span style="font-size:12px;font-weight:600;color:${syn.active ? "var(--ui-state-ok)" : "var(--ui-text-secondary)"}">
                        ${syn.active ? `生效于 ${syn.activeFloor.toUpperCase()}` : "待同层派驻"}
                      </span>
                    </div>`,
                  )
                  .join("")}
              </div>`
          : this.crewTab === "vips"
            ? `${
                this.ranking?.favoriteVipId
                  ? (() => {
                      const fv = data.bunker.vips.find((x) => x.id === this.ranking?.favoriteVipId);
                      return fv
                        ? `<div class="welcome-model-bar" style="margin-bottom:2px">
                            <span>本周主力 API 模型：<strong>${esc(this.ranking.favoriteModelFamily || this.ranking.personalTopModel || "")}</strong></span>
                            <span style="color:#ffe49c;font-weight:600">「${esc(fv.name)}」接待 +50% 积分与双倍羁绊</span>
                          </div>`
                        : "";
                    })()
                  : ""
              }<div class="kv-line" style="border-top:0;padding-top:0">
                <span>每日可投喂特调饮品 ${data.bunker.vipGiftsToday}/${data.bunker.maxDailyVipGifts} 次，羁绊达 Lv.3 可签约 B1 首席顾问</span>
                <strong>邀请函 ${data.bunker.vipInvites} 张</strong>
              </div>
              <div class="grouped-list">
                ${data.bunker.vips
                  .map(
                    (v) => `
                    <div class="vip-card ${v.isAdvisor || v.id === this.ranking?.favoriteVipId ? "is-highlight" : ""}${this.lastFlashKey === `vip:${v.id}` ? " is-just-upgraded" : ""}" data-flash-key="vip:${v.id}">
                      <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1">
                        <img src="${(import.meta.env?.BASE_URL || "/").replace(/\/?$/, "/")}assets/bunker-aaa/troupe/${v.id}.webp" alt="${esc(v.name)}" style="width:48px;height:48px;border-radius:8px;object-fit:cover;border:1.5px solid ${v.accentColor};flex-shrink:0" />
                        <div style="min-width:0;flex:1">
                          <div class="row-title" style="flex-wrap:wrap">
                            <span style="color:${v.accentColor};font-weight:600">${esc(v.name)}</span>
                            <span class="floor-code">羁绊 Lv.${v.affinityLevel}/10</span>
                            ${v.id === this.ranking?.favoriteVipId ? `<span class="tier-pill is-t3">主力模型 +50%</span>` : ""}
                            ${v.isAdvisor ? `<span class="tier-pill is-t2">B1 首席驻场中</span>` : ""}
                          </div>
                          <div class="row-meta">「${esc(v.affinityLevel >= 2 ? v.bondQuote : v.quote)}」</div>
                          <div class="row-meta" style="color:var(--ui-accent-cyan)">顾问被动（Lv.3 解锁）：${esc(v.advisorPassive)}</div>
                        </div>
                      </div>
                      <div style="display:flex;flex-direction:column;gap:5px;align-items:flex-end">
                        <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end">
                          <button type="button" class="action-btn is-ghost" style="height:28px;padding:0 8px;font-size:11px" data-vip-gift="${v.id}" ${data.bunker.vipGiftsToday >= data.bunker.maxDailyVipGifts || data.points < data.bunker.vipGiftCost ? "disabled" : ""}>${data.bunker.vipGiftsToday >= data.bunker.maxDailyVipGifts ? "今日已满" : `投喂${esc(v.favDrink.slice(-2))} (${data.bunker.vipGiftCost})`}</button>
                          <button type="button" class="action-btn is-gold" style="height:28px;padding:0 8px;font-size:11px" data-vip-summon="${v.id}" ${data.bunker.vipInvites > 0 ? "" : "disabled"}>邀请入场</button>
                          ${data.bunker.vipInvites >= 5 ? `<button type="button" class="action-btn is-gold" style="height:28px;padding:0 8px;font-size:11px" data-vip-batch="${v.id}" data-count="5">连邀 ×5</button>` : ""}
                          ${data.bunker.vipInvites >= 2 ? `<button type="button" class="action-btn is-cyan" style="height:28px;padding:0 8px;font-size:11px" data-vip-batch="${v.id}" data-count="${Math.min(data.bunker.vipInvites, 50)}">全用 ×${Math.min(data.bunker.vipInvites, 50)}</button>` : ""}
                        </div>
                        <button type="button" class="action-btn ${v.isAdvisor ? "is-cyan" : "is-ghost"}" style="height:27px;padding:0 8px;font-size:11px;width:100%" data-vip-advisor="${v.id}" ${v.canSignAdvisor ? "" : "disabled"}>
                          ${v.isAdvisor ? "解除驻场顾问" : v.canSignAdvisor ? "签约 B1 首席顾问" : `差 ${Math.max(1, 3 - v.affinityLevel)} 级签约顾问`}
                        </button>
                      </div>
                    </div>`,
                  )
                  .join("")}
              </div>`
            : `<div class="kv-line" style="border-top:0;padding-top:0">
                <span>派小马定时外出探矿收菜，小马星级越高大成功 1.5x 概率越高</span>
                <strong>进行中 ${exp.active.length}/${exp.maxSlots} 队</strong>
              </div>
              ${
                exp.active.length > 0
                  ? `<div class="grouped-list" style="margin-bottom:10px">
                      ${exp.active
                        .map(
                          (a) => `
                          <div class="grouped-row ${a.ready ? "is-highlight" : ""}">
                            <div>
                              <div class="row-title">
                                <span class="floor-code">${esc(a.crewName)}</span>
                                <span>${esc(a.missionName)}</span>
                              </div>
                              <div class="row-meta">${a.ready ? "已满载返航，立即开启战利品箱" : `预计返航倒计时：${fmtDuration(a.remainingSec)}`}</div>
                            </div>
                            <button type="button" class="action-btn ${a.ready ? "is-gold" : "is-ghost"}" data-exp-claim="${a.id}" ${a.ready ? "" : "disabled"}>
                              ${a.ready ? "领取战利品" : fmtDuration(a.remainingSec)}
                            </button>
                          </div>`,
                        )
                        .join("")}
                    </div>`
                  : ""
              }
              <div class="grouped-list">
                ${exp.catalog
                  .map((m) => {
                    const canStart = exp.active.length < exp.maxSlots && idleCrew.length > 0;
                    return `
                      <div class="grouped-row">
                        <div>
                          <div class="row-title">
                            <span class="floor-code">${esc(m.durationLabel)}</span>
                            <span>${esc(m.name)}</span>
                          </div>
                          <div class="row-meta">${esc(m.summary)}</div>
                        </div>
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end">
                          <select class="slot-select" data-exp-crew="${m.id}" ${canStart ? "" : "disabled"}>
                            ${
                              idleCrew.length > 0
                                ? idleCrew.map((c) => `<option value="${c.id}">${esc(c.name)} (${c.stars}星)</option>`).join("")
                                : `<option value="">暂无空闲小马</option>`
                            }
                          </select>
                          <button type="button" class="action-btn is-gold" data-exp-start="${m.id}" ${canStart ? "" : "disabled"}>派遣</button>
                        </div>
                      </div>`;
                  })
                  .join("")}
              </div>`
      }
    `;

    bodyEl.querySelectorAll<HTMLButtonElement>("[data-ctab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.sound.playTabSwitch();
        this.crewTab = btn.dataset.ctab as CrewTab;
        this.renderPanel();
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-crew-recruit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cid = btn.dataset.crewRecruit!;
        const origin = this.captureAnchorPoint(btn);
        void this.gateway.recruitCrew(cid).then((res) => {
          this.appData = res.data;
          if (res.ok) {
            this.sound.playUpgrade();
            this.triggerRowFlash(`crew:${cid}`);
            spawnFloatingDelta(this.root, origin, "小马入驻 图鉴 +3%", "gold");
            spawnFlyingOrbs(this.root, origin, "[data-stat-yield]", 6, "gold");
          }
          this.syncCanvas();
          this.updateHud();
          this.renderPanel();
          this.showToast(res.message);
        });
      });
    });
    bodyEl.querySelectorAll<HTMLSelectElement>("[data-crew-assign]").forEach((sel) => {
      sel.addEventListener("change", () => {
        const cid = sel.dataset.crewAssign!;
        void this.gateway.assignCrew(cid, sel.value as UndergroundFloorId | "").then((res) => {
          this.appData = res.data;
          if (res.ok) {
            this.sound.playClick();
            this.triggerRowFlash(`crew:${cid}`);
          }
          this.syncCanvas();
          this.updateHud();
          this.renderInspector();
          this.renderPanel();
          this.showToast(res.message);
        });
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-crew-star]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cid = btn.dataset.crewStar!;
        const origin = this.captureAnchorPoint(btn);
        void this.gateway.starUpCrew(cid).then((res) => {
          this.appData = res.data;
          if (res.ok) {
            this.sound.playEvolution();
            this.triggerRowFlash(`crew:${cid}`);
            const cObj = this.appData.bunker.crew.find((x) => x.id === cid);
            spawnFloatingDelta(this.root, origin, `升星成功 ${cObj?.stars ?? ""}星`, "gold");
            spawnFlyingOrbs(this.root, origin, "[data-stat-yield]", 7, "gold");
          }
          this.syncCanvas();
          this.updateHud();
          this.renderPanel();
          this.showToast(res.message);
        });
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-vip-summon]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const vipId = btn.dataset.vipSummon!;
        this.closePanel();
        const spawned = this.canvas.summonAiVip(vipId, true);
        if (spawned) {
          this.sound.playCoin();
          this.showToast(`${spawned.name} 已乘黄铜电梯入场，点击人物即可接待领奖`);
        }
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-vip-batch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const vipId = btn.dataset.vipBatch!;
        const count = Math.max(1, Number(btn.dataset.count || 1));
        const isFav = this.ranking?.favoriteVipId === vipId;
        const origin = this.captureAnchorPoint(btn);
        btn.disabled = true;
        void this.gateway.greetAiVip(vipId, true, isFav, count).then((res) => {
          this.appData = res.data;
          if (res.ok) {
            this.sound.playUpgrade();
            this.triggerRowFlash(`vip:${vipId}`);
            spawnFloatingDelta(this.root, origin, `连邀 ×${res.invitedCount}  +${res.awarded} 积分`, "gold");
            spawnFlyingOrbs(this.root, origin, "[data-hud-points]", Math.min(12, 4 + res.invitedCount), "gold");
            this.canvas.summonAiVip(vipId, false);
            this.showToast(
              `已一键招待「${res.name}」×${res.invitedCount}，获得 +${res.awarded} 积分${res.extra ? `，${res.extra}` : ""}`,
            );
          } else {
            this.showToast(res.extra || "批量邀请失败");
          }
          this.syncCanvas();
          this.updateHud();
          this.renderPanel();
        });
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-vip-gift]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const vid = btn.dataset.vipGift!;
        const origin = this.captureAnchorPoint(btn);
        void this.gateway.giftAiVip(vid).then((res) => {
          this.appData = res.data;
          if (res.ok) {
            this.sound.playCoin();
            this.triggerRowFlash(`vip:${vid}`);
            spawnFloatingDelta(this.root, origin, "羁绊提升 +1", "cyan");
          }
          this.syncCanvas();
          this.updateHud();
          this.renderPanel();
          this.showToast(res.message);
        });
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-vip-advisor]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const vid = btn.dataset.vipAdvisor!;
        const origin = this.captureAnchorPoint(btn);
        void this.gateway.setAdvisorVip(vid).then((res) => {
          this.appData = res.data;
          if (res.ok) {
            this.sound.playUpgrade();
            this.triggerRowFlash(`vip:${vid}`);
            if (this.appData.bunker.advisorVipId) {
              this.canvas.celebrateFloor("b1", "首席顾问入驻 B1", "#ffd866", "milestone");
              spawnFloatingDelta(this.root, origin, "B1 首席顾问就位", "gold");
              spawnFlyingOrbs(this.root, origin, "[data-stat-yield]", 6, "gold");
            }
          }
          this.syncCanvas();
          this.updateHud();
          this.renderPanel();
          this.showToast(res.message);
        });
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-exp-start]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mid = btn.dataset.expStart!;
        const sel = bodyEl.querySelector<HTMLSelectElement>(`[data-exp-crew="${mid}"]`);
        const cid = sel?.value || "";
        if (!cid) return;
        const origin = this.captureAnchorPoint(btn);
        void this.gateway.startExpedition(mid, cid).then((res) => {
          this.appData = res.data;
          if (res.ok) {
            this.sound.playClick();
            spawnFloatingDelta(this.root, origin, "远征队已出发", "cyan");
          }
          this.updateHud();
          this.renderPanel();
          this.showToast(res.message);
        });
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-exp-claim]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const origin = this.captureAnchorPoint(btn);
        void this.gateway.claimExpedition(btn.dataset.expClaim!).then((res) => {
          this.appData = res.data;
          if (res.ok) {
            if (res.greatSuccess) this.sound.playEvolution();
            else this.sound.playUpgrade();
            this.canvas.celebrateFloor(
              "b4",
              res.greatSuccess ? "远征大成功 x1.5" : "远征满载归来",
              "#ffd866",
              res.greatSuccess ? "milestone" : "normal",
            );
            spawnFloatingDelta(this.root, origin, res.greatSuccess ? "远征大成功 x1.5" : "战利品已入库", "gold");
            spawnFlyingOrbs(this.root, origin, "[data-hud-points]", 7, "gold");
          }
          this.syncCanvas();
          this.updateHud();
          this.renderPanel();
          this.showToast(res.message);
        });
      });
    });
  }

  private renderGachaPanel(titleEl: HTMLElement, bodyEl: HTMLElement, data: BunkerAppData): void {
    titleEl.innerHTML = `${uiIcon("gacha", 16)}<span>B3 幸运扭蛋机</span>`;
    const g = data.bunker.gacha;
    const canOne = g.tickets >= 1 || data.points >= g.singleCost;
    const canTen = g.tickets >= 10 || data.points >= g.tenCost;

    bodyEl.innerHTML = `
      <div class="hairline-ledger">
        <div class="hairline-ledger-cell">
          <span class="hairline-ledger-lbl">扭蛋币 / 可用积分</span>
          <span class="hairline-ledger-val is-gold">${g.tickets} 枚 / ${data.points}</span>
        </div>
        <div class="hairline-ledger-cell">
          <span class="hairline-ledger-lbl">距 SR 保底</span>
          <span class="hairline-ledger-val">${Math.max(1, 10 - g.pitySr)} 抽</span>
        </div>
        <div class="hairline-ledger-cell">
          <span class="hairline-ledger-lbl">距 SSR 保底</span>
          <span class="hairline-ledger-val is-cyan">${Math.max(1, 30 - g.pitySsr)} 抽</span>
        </div>
      </div>
      <div class="gacha-stage">
        <div class="gacha-orb ${this.gachaSpinning ? "is-shaking" : ""}">
          ${uiIcon("gacha", 40)}
        </div>
        <div style="font-size:var(--fs-sm);color:var(--ui-text-secondary);text-align:center">
          奖池掉落：10 位 3A 小马整卡与升星碎片、12 种 R/SR/SSR 楼层增益芯片、AI 天团 VIP 邀请函
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
          <button type="button" class="action-btn is-gold" data-gacha-roll="1" ${canOne && !this.gachaSpinning ? "" : "disabled"}>
            ${uiIcon("spark", 14)}<span>${g.tickets >= 1 ? "单抽（消耗 1 扭蛋币）" : `单抽（${g.singleCost} 积分）`}</span>
          </button>
          <button type="button" class="action-btn is-cyan" data-gacha-roll="10" ${canTen && !this.gachaSpinning ? "" : "disabled"}>
            ${uiIcon("gift", 14)}<span>${g.tickets >= 10 ? "十连（消耗 10 扭蛋币）" : `十连必出 SR+（${g.tenCost} 积分）`}</span>
          </button>
        </div>
        ${
          this.lastGachaRewards.length > 0
            ? `<div class="gacha-grid">
                ${this.lastGachaRewards
                  .map(
                    (r, idx) => `
                    <div class="gacha-card craft-surface is-${r.rarity}${this.gachaJustRolled ? " is-stagger" : ""}" style="--card-idx:${idx}">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
                        <span class="rarity-tag rarity-${r.rarity}">${r.rarity}</span>
                        ${r.isNew ? `<span style="font-size:10px;color:var(--ui-state-ok);font-weight:600">NEW</span>` : ""}
                      </div>
                      <div style="font-size:var(--fs-md);font-weight:600;color:var(--ui-text-primary)">${esc(r.name)}</div>
                      <div style="font-size:11px;color:var(--ui-text-secondary)">${esc(r.detail)}</div>
                    </div>`,
                  )
                  .join("")}
              </div>`
            : ""
        }
      </div>
    `;
    this.gachaJustRolled = false;

    bodyEl.querySelectorAll<HTMLButtonElement>("[data-gacha-roll]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (this.gachaSpinning) return;
        const count = Number(btn.dataset.gachaRoll) === 10 ? 10 : 1;
        this.gachaSpinning = true;
        this.sound.playUpgrade();
        this.renderPanel();
        void this.gateway.rollGacha(count).then((res) => {
          window.setTimeout(() => {
            this.gachaSpinning = false;
            this.appData = res.data;
            this.lastGachaRewards = res.rewards;
            this.gachaJustRolled = true;
            const ssrHit = res.rewards.find((r) => r.rarity === "SSR");
            if (ssrHit) {
              this.sound.playEvolution();
              showEvolutionRibbon(this.root, "SSR 出货", ssrHit.name, ssrHit.detail, "gold");
            } else {
              this.sound.playCoin();
            }
            this.syncCanvas();
            this.updateHud();
            this.renderPanel();
            if (!ssrHit) this.showToast(res.message);
          }, 420);
        });
      });
    });
  }

  private renderRankingPanel(titleEl: HTMLElement, bodyEl: HTMLElement, data: BunkerAppData): void {
    titleEl.innerHTML = `${uiIcon("trophy", 16)}<span>全站榜单、实景串门与奇观共建</span>`;
    const snap = this.ranking;
    const doneKudos = Boolean(data.kudosGivenToday);
    const stationTotal = this.weeklyStationTokens || snap?.totalTokens || 0;
    const milestones = buildStationMilestones(stationTotal, data.bunker.claimedMilestones, data.bunker.prosperity);
    const wd = data.bunker.wonder;
    const soc = data.bunker.social;

    const wonderRailHtml = renderMilestoneRailHtml(
      wd.tiers.map((wt) => ({
        id: `wd-${wt.tier}`,
        shortLabel: `${wt.target}`,
        title: `奇观阶段 ${wt.tier} (需投料 ${wt.minContrib})`,
        target: wt.target,
        reward: wt.rewardSummary,
        status: wt.claimed ? "claimed" : wt.claimable ? "claimable" : "locked",
      })),
      wd.progress,
      wd.tiers[wd.tiers.length - 1]?.target ?? 40000,
      `周度星际奇观总进度 ${wd.progress}`,
      `全服常驻产速 +${wd.globalYieldPct}%`,
    );

    const msRailHtml = renderMilestoneRailHtml(
      milestones.map((m) => ({
        id: m.id,
        shortLabel: fmtTokens(m.targetTokens),
        title: `${m.label} (需繁荣 ${m.minProsperity})`,
        target: m.targetTokens,
        reward: m.rewardSummary,
        status: m.claimed ? "claimed" : m.claimable ? "claimable" : "locked",
      })),
      stationTotal,
      milestones[milestones.length - 1]?.targetTokens ?? 80_000_000_000,
      `全站本周累计消耗 ${fmtTokens(stationTotal)}`,
      `当前个人繁荣度 ${data.bunker.prosperity}`,
    );

    bodyEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div class="spring-seg" data-spring-seg="ranking">
          <div class="spring-seg-thumb"></div>
          <button type="button" class="spring-seg-btn" data-active="${this.rankTab === "tokens"}" data-rtab="tokens">算力 TOP 10</button>
          <button type="button" class="spring-seg-btn" data-active="${this.rankTab === "bunker"}" data-rtab="bunker">繁荣串门榜</button>
          <button type="button" class="spring-seg-btn" data-active="${this.rankTab === "wonder"}" data-rtab="wonder">${uiIcon("spark", 13)}<span>奇观共建</span></button>
          <button type="button" class="spring-seg-btn" data-active="${this.rankTab === "milestones"}" data-rtab="milestones">${uiIcon("gift", 13)}<span>周耗空投</span></button>
        </div>
        ${
          this.rankTab === "tokens"
            ? `<div class="spring-seg is-cyan" data-spring-seg="rank-period">
                <div class="spring-seg-thumb"></div>
                ${(["today", "week", "month"] as RankingPeriod[])
                  .map(
                    (p) => `<button type="button" class="spring-seg-btn" style="height:26px;padding:0 9px" data-active="${this.period === p}" data-rperiod="${p}">
                      ${p === "today" ? "日" : p === "week" ? "周" : "月"}
                    </button>`,
                  )
                  .join("")}
              </div>`
            : `<span style="font-size:12px;color:var(--ui-accent-cyan)">今日串门互助 ${soc.helpsToday}/${soc.maxDailyHelps}</span>`
        }
      </div>

      ${
        this.rankTab === "wonder"
          ? `<div class="hairline-ledger">
              <div class="hairline-ledger-cell">
                <span class="hairline-ledger-lbl">全站奇观总进度</span>
                <span class="hairline-ledger-val is-cyan">${wd.progress}</span>
              </div>
              <div class="hairline-ledger-cell">
                <span class="hairline-ledger-lbl">我已投料</span>
                <span class="hairline-ledger-val is-gold">${wd.myContributed}</span>
              </div>
              <div class="hairline-ledger-cell">
                <span class="hairline-ledger-lbl">全服产速增益</span>
                <span class="hairline-ledger-val is-ok">+${wd.globalYieldPct}%</span>
              </div>
            </div>
            ${wonderRailHtml}
            <div class="grouped-list">
              <div class="grouped-row is-highlight${this.lastFlashKey === "wonder:contrib" ? " is-just-upgraded" : ""}">
                <div style="flex:1;min-width:0">
                  <div class="row-title">
                    <span class="floor-code">投料共建</span>
                    <span>今日已投料 ${wd.contributesToday}/${wd.maxDailyContributes} 次（全站流量与玩家投料共同推进奇观）</span>
                  </div>
                  <div class="row-meta">个人达标后即可解锁对应阶段宝箱，每次投料同步 +15 赛季经验与概率获赠小马碎片</div>
                </div>
                <button type="button" class="action-btn is-gold" data-wonder-contrib ${wd.contributesToday >= wd.maxDailyContributes || data.points < wd.contributeCost ? "disabled" : ""}>
                  ${wd.contributesToday >= wd.maxDailyContributes ? "今日已满" : `投料 (${wd.contributeCost})`}
                </button>
              </div>
              ${wd.tiers
                .map(
                  (wt) => `
                  <div class="grouped-row ${wt.claimable ? "is-highlight" : ""}${this.lastFlashKey === `wonder:${wt.tier}` ? " is-just-upgraded" : ""}">
                    <div>
                      <div class="row-title">
                        <span class="floor-code">阶段 ${wt.tier}（进度 ${wt.target}）</span>
                        <span>${esc(wt.rewardSummary)}</span>
                      </div>
                      <div class="row-meta">领取门槛：个人本周累计投料满 ${wt.minContrib}（当前 ${wd.myContributed}/${wt.minContrib}）</div>
                    </div>
                    <div>
                      ${
                        wt.claimed
                          ? `<span style="font-size:11px;color:var(--ui-state-ok);font-weight:600">本周已领</span>`
                          : wt.claimable
                            ? `<button type="button" class="action-btn is-gold" data-wonder-claim="${wt.tier}">领取宝箱</button>`
                            : wt.reached
                              ? `<span style="font-size:11px;color:var(--ui-accent-gold)">差投料 ${Math.max(0, wt.minContrib - wd.myContributed)}</span>`
                              : `<span style="font-size:11px;color:var(--ui-text-secondary)">${wd.progress}/${wt.target}</span>`
                      }
                    </div>
                  </div>`,
                )
                .join("")}
              ${
                soc.recentLogs.length > 0
                  ? `<div class="grouped-row">
                      <div>
                        <div class="row-title">邻里串门留言簿</div>
                        ${soc.recentLogs.map((lg) => `<div class="row-meta">${esc(lg)}</div>`).join("")}
                      </div>
                    </div>`
                  : ""
              }
            </div>`
          : this.rankTab === "milestones"
          ? `${msRailHtml}
            <div class="grouped-list">
              ${milestones
                .map((m) => {
                  const pct = Math.min(100, Math.round((stationTotal / m.targetTokens) * 100));
                  const btn = m.claimed
                    ? `<span style="font-size:11px;color:var(--ui-state-ok);font-weight:600">本周已领</span>`
                    : m.claimable
                      ? `<button type="button" class="action-btn is-gold" data-claim-ms="${m.id}">领取空投</button>`
                      : m.reached
                        ? `<span style="font-size:11px;color:var(--ui-accent-gold)">需繁荣 ${m.minProsperity}</span>`
                        : `<span style="font-size:11px;color:var(--ui-text-secondary)">${pct}%</span>`;
                  return `
                    <div class="grouped-row ${m.claimable ? "is-highlight" : ""}${this.lastFlashKey === `ms:${m.id}` ? " is-just-upgraded" : ""}">
                      <div>
                        <div class="row-title"><span>${esc(m.label)}</span><span class="floor-code">${esc(m.rewardSummary)}</span></div>
                        <div class="row-meta">领取门槛：全站达标且个人地堡繁荣度满 ${m.minProsperity}（当前 ${data.bunker.prosperity}）</div>
                        <div class="hairline-bar" style="margin-top:6px"><div class="hairline-fill" style="width:${pct}%"></div></div>
                      </div>
                      <div>${btn}</div>
                    </div>`;
                })
                .join("")}
            </div>`
          : `<div class="grouped-list">
              ${
                this.rankTab === "tokens"
                  ? (snap?.players ?? [])
                      .map(
                        (p) => `
                        <div class="rank-row ${p.self ? "is-self" : ""}">
                          <span class="rank-num ${p.rank <= 3 ? `top-${p.rank}` : ""}">${p.rank}</span>
                          <div>
                            <div class="row-title">${esc(p.name)}${p.self ? " (我)" : ""}</div>
                            <div class="row-meta">${esc(p.title)}  ${p.requests} 次</div>
                          </div>
                          <div style="display:flex;align-items:center;gap:8px">
                            <span style="color:var(--ui-accent-cyan);font-weight:600">${fmtTokens(p.tokens)}</span>
                            ${
                              !p.self && p.userId !== undefined
                                ? `<button type="button" class="action-btn is-gold" style="height:28px;padding:0 8px;font-size:var(--fs-sm)" data-visit-uid="${p.userId}" data-visit-name="${esc(p.name)}">
                                    ${uiIcon("visit", 12)}<span>串门</span>
                                  </button>
                                  <button type="button" class="action-btn is-ghost" style="height:28px;padding:0 8px;font-size:var(--fs-sm)" data-kudos-uid="${p.userId}" ${doneKudos ? "disabled" : ""}>
                                    ${uiIcon("coffee", 12)}<span>${doneKudos ? "已请" : "+5"}</span>
                                  </button>`
                                : ""
                            }
                          </div>
                        </div>`,
                      )
                      .join("")
                  : data.bunker.leaderboard
                      .map(
                        (r) => `
                        <div class="rank-row ${r.self ? "is-self" : ""}">
                          <span class="rank-num ${r.rank <= 3 ? `top-${r.rank}` : ""}">${r.rank}</span>
                          <div>
                            <div class="row-title">${esc(r.name)}${r.self ? " (我)" : ""}</div>
                            <div class="row-meta">纪元 ${r.era ?? 1}  深度 ${esc(r.deepestCode)}  总等级 Lv.${r.totalLevel}</div>
                          </div>
                          <div style="display:flex;align-items:center;gap:8px">
                            <span style="color:var(--ui-accent-gold);font-weight:600">${r.prosperity}</span>
                            ${
                              !r.self
                                ? `<button type="button" class="action-btn is-gold" style="height:28px;padding:0 8px;font-size:var(--fs-sm)" data-visit-uid="${r.userId}" data-visit-name="${esc(r.name)}">
                                    ${uiIcon("visit", 12)}<span>串门</span>
                                  </button>`
                                : ""
                            }
                          </div>
                        </div>`,
                      )
                      .join("")
              }
            </div>`
      }
    `;

    bodyEl.querySelectorAll<HTMLButtonElement>("[data-rtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.sound.playTabSwitch();
        this.rankTab = btn.dataset.rtab as RankTab;
        this.renderPanel();
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-rperiod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.sound.playTabSwitch();
        this.period = btn.dataset.rperiod as RankingPeriod;
        void this.refreshRankingOnly();
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-kudos-uid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const origin = this.captureAnchorPoint(btn);
        void this.gateway.sendKudos(btn.dataset.kudosUid!).then((res) => {
          this.appData = res.data;
          this.sound.playCoin();
          if (res.awarded > 0) {
            spawnFloatingDelta(this.root, origin, `+${res.awarded} 积分`, "ok");
            spawnFlyingOrbs(this.root, origin, "[data-hud-points]", 4, "ok");
          }
          this.updateHud();
          this.renderPanel();
          this.showToast(`请同站好友喝了冰红茶，获得 ${res.awarded} 积分`);
        });
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-claim-ms]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mid = btn.dataset.claimMs!;
        const origin = this.captureAnchorPoint(btn);
        void this.gateway.claimMilestone(mid, stationTotal).then((res) => {
          this.appData = res.data;
          if (res.ok) {
            this.sound.playUpgrade();
            this.triggerRowFlash(`ms:${mid}`);
            spawnFloatingDelta(this.root, origin, "周耗空投已入库", "gold");
            spawnFlyingOrbs(this.root, origin, "[data-hud-points]", 8, "gold");
          }
          this.syncCanvas();
          this.updateHud();
          this.renderPanel();
          this.showToast(res.message);
        });
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-visit-uid]").forEach((btn) => {
      btn.addEventListener("click", () => {
        void this.enterVisitMode(btn.dataset.visitUid!, btn.dataset.visitName || "");
      });
    });
    bodyEl.querySelector<HTMLElement>("[data-wonder-contrib]")?.addEventListener("click", (e) => {
      const origin = this.captureAnchorPoint(e.currentTarget as HTMLElement);
      void this.gateway.contributeWonder(stationTotal).then((res) => {
        this.appData = res.data;
        if (res.ok) {
          this.sound.playCoin();
          this.triggerRowFlash("wonder:contrib");
          spawnFloatingDelta(this.root, origin, "奇观投料成功", "cyan");
          spawnFlyingOrbs(this.root, origin, "[data-stat-yield]", 5, "cyan");
        }
        this.syncCanvas();
        this.updateHud();
        this.renderPanel();
        this.showToast(res.message);
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-wonder-claim]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tier = Number(btn.dataset.wonderClaim);
        const origin = this.captureAnchorPoint(btn);
        void this.gateway.claimWonderTier(tier, stationTotal).then((res) => {
          this.appData = res.data;
          if (res.ok) {
            this.sound.playUpgrade();
            this.triggerRowFlash(`wonder:${tier}`);
            spawnFloatingDelta(this.root, origin, `奇观阶段 ${tier} 已领`, "gold");
            spawnFlyingOrbs(this.root, origin, "[data-hud-points]", 8, "gold");
          }
          this.syncCanvas();
          this.updateHud();
          this.renderPanel();
          this.showToast(res.message);
        });
      });
    });
  }

  private renderQuestsPanel(titleEl: HTMLElement, bodyEl: HTMLElement, data: BunkerAppData): void {
    titleEl.innerHTML = `${uiIcon("tasks", 16)}<span>每日连签、月度通行证与终身成就</span>`;
    const checked = data.quests.find((q) => q.key === "checkin")?.done ?? false;
    const qc = this.getQuestClaimCounts(data);
    const st = data.bunker.streak;
    const sp = data.bunker.season;
    const ach = data.bunker.achievements;
    const cycleDays = st.totalCheckins % 30;
    const spPct = Math.min(100, Math.round((sp.currentLevelXp / Math.max(1, sp.xpPerLevel)) * 100));
    const sortedAch = [...ach.list].sort((a, b) => Number(b.claimable) - Number(a.claimable) || Number(a.claimed) - Number(b.claimed));

    const attendanceWaffleHtml = renderMagneticWaffleHtml({
      id: "attendance",
      cols: 10,
      title: "30 天全勤印章矩阵",
      heroValue: `${cycleDays}/30 天`,
      heroSub: `已获全勤勋章 ${st.monthlyMedals} 枚 (永久产速 +${st.monthlyMedals * 5}%)`,
      cells: Array.from({ length: 30 }, (_, idx) => {
        const dayNum = idx + 1;
        const done = dayNum <= cycleDays;
        const isMilestone = dayNum % 7 === 0 || dayNum === 30;
        return {
          id: `day-${dayNum}`,
          label: `周期第 ${dayNum} 天`,
          detail: dayNum === 30 ? "颁授永久全勤勋章 (+5% 全局产速)" : dayNum % 7 === 0 ? "周满签额外 +2 扭蛋币 +1 邀请函" : "每日签到 +积分 +1 扭蛋币 +120 EXP",
          statusText: done ? "已打卡" : isMilestone ? "里程碑" : "待打卡",
          category: isMilestone ? "milestone" : "normal",
          state: done ? "claimed" : isMilestone ? "claimable" : "locked",
          color: dayNum === 30 ? "#57d68d" : "#e8b55c",
        };
      }),
    });

    const seasonWaffleHtml = renderMagneticWaffleHtml({
      id: "season",
      cols: 10,
      title: `${sp.monthKey} 赛季通行证矩阵`,
      heroValue: `Lv.${sp.level}/${sp.maxLevel}`,
      heroSub: `本级经验 ${sp.currentLevelXp}/${sp.xpPerLevel} EXP (点击青色高亮格可直接领取)`,
      cells: sp.rewards.map((r) => ({
        id: `sp-${r.level}`,
        label: `通行证 Lv.${r.level}`,
        detail: r.summary,
        statusText: r.claimed ? "已领取" : r.claimable ? "可领取" : `Lv.${r.level} 解锁`,
        category: r.claimed ? "claimed" : r.claimable ? "claimable" : "locked",
        state: r.claimed ? "claimed" : r.claimable ? "claimable" : "locked",
        color: r.level % 10 === 0 ? "#57d68d" : "#e8b55c",
        actionAttr: r.claimable ? `data-season-claim="${r.level}"` : undefined,
      })),
    });

    const achCatColors: Record<string, string> = {
      基建: "#e8b55c",
      收集: "#5ce6ff",
      经营: "#57d68d",
      传奇: "#c792ff",
    };
    const mapAchBucket = (rawCat: string): string => {
      if (rawCat === "掘进" || rawCat === "建设") return "基建";
      if (rawCat === "马团" || rawCat === "芯片" || rawCat === "天团") return "收集";
      if (rawCat === "飞升") return "传奇";
      return "经营";
    };
    const achCatOrder = ["基建", "收集", "经营", "传奇"];
    const achWaffleHtml = renderMagneticWaffleHtml({
      id: "achievements",
      cols: 8,
      title: "终身成就 24 格磁力矩阵",
      heroValue: `${ach.claimedCount}/${ach.totalCount}`,
      heroSub: `当前常驻成就光环 +${ach.claimedCount * 2}% (全满 +${ach.totalCount * 2}%)`,
      cells: ach.list.map((a) => {
        const bucket = mapAchBucket(a.category);
        return {
          id: a.id,
          label: `${a.category} ${a.name}`,
          detail: `${a.desc} (${a.progress}/${a.target})`,
          statusText: a.claimed ? "已达成 +2%" : a.claimable ? "可领取" : `${Math.min(100, Math.round((a.progress / Math.max(1, a.target)) * 100))}%`,
          category: bucket,
          state: a.claimed ? "claimed" : a.claimable ? "claimable" : "locked",
          color: achCatColors[bucket] ?? "#e8b55c",
          actionAttr: a.claimable ? `data-ach-claim="${a.id}"` : undefined,
        };
      }),
      categories: achCatOrder.map((cat) => {
        const items = ach.list.filter((a) => mapAchBucket(a.category) === cat);
        const done = items.filter((a) => a.claimed).length;
        return { id: cat, label: cat, countText: `${done}/${items.length}`, color: achCatColors[cat] ?? "#e8b55c" };
      }),
    });

    bodyEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div class="spring-seg" data-spring-seg="quests">
          <div class="spring-seg-thumb"></div>
          <button type="button" class="spring-seg-btn" data-active="${this.questTab === "daily"}" data-qtab="daily">${uiIcon("tasks", 13)}<span>每日与连签${qc.daily ? ` (${qc.daily})` : ""}</span></button>
          <button type="button" class="spring-seg-btn" data-active="${this.questTab === "season"}" data-qtab="season">${uiIcon("gift", 13)}<span>月度通行证 Lv.${sp.level}${qc.season ? ` (${qc.season})` : ""}</span></button>
          <button type="button" class="spring-seg-btn" data-active="${this.questTab === "achievements"}" data-qtab="achievements">${uiIcon("trophy", 13)}<span>终身成就 (${ach.claimedCount}/${ach.totalCount})${qc.achievements ? ` +${qc.achievements}` : ""}</span></button>
        </div>
      </div>

      ${
        this.questTab === "daily"
          ? `<div class="mascot-bar craft-surface" data-mascot-slot="cow-boss">
              <div class="mascot-avatar">${COW_BOSS_MASCOT_SVG}</div>
              <div style="flex:1;min-width:0">
                <div class="row-title">牛老板全勤站  连签 ${st.current} 天（累计 ${st.totalCheckins} 天）</div>
                <div class="row-meta">每满 7 天额外送 2 扭蛋币与 1 邀请函；每累计 30 天颁授永久全勤勋章（已获 ${st.monthlyMedals} 枚，永久产速 +${st.monthlyMedals * 5}%）</div>
              </div>
              <button type="button" class="action-btn ${checked ? "is-ghost" : "is-gold"}" data-q-checkin ${checked ? "disabled" : ""}>
                ${checked ? `${uiIcon("check", 14)}<span>已签到</span>` : `<span>签到领奖</span>`}
              </button>
            </div>
            ${attendanceWaffleHtml}
            <div class="grouped-list">
              ${data.quests
                .map(
                  (q) => `
                  <div class="grouped-row ${q.done ? "is-highlight" : ""}">
                    <div>
                      <div class="row-title">
                        ${q.done ? uiIcon("check", 14) : uiIcon("spark", 14)}
                        <span>${esc(q.label)}</span>
                      </div>
                      <div class="row-meta">${esc(q.description)}</div>
                    </div>
                    <span style="color:${q.done ? "var(--ui-state-ok)" : "var(--ui-accent-gold)"};font-weight:600;white-space:nowrap">${q.done ? `已领 +${q.rewardPoints}` : q.key === "checkin" ? `待签到 +${q.rewardPoints}` : `达成即发 +${q.rewardPoints}`}</span>
                  </div>`,
                )
                .join("")}
            </div>`
          : this.questTab === "season"
            ? `${seasonWaffleHtml}
              <div class="grouped-list">
                <div class="grouped-row is-highlight">
                  <div style="flex:1;min-width:0">
                    <div class="row-title">
                      <span class="floor-code">${esc(sp.monthKey)} 算力赛季</span>
                      <span style="color:var(--ui-accent-cyan);font-weight:600">当前 Lv.${sp.level}/${sp.maxLevel}</span>
                      ${sp.completedSeasons > 0 ? `<span class="floor-code">满级奖杯 ${sp.completedSeasons}</span>` : ""}
                    </div>
                    <div class="row-meta">签到、收产出、升楼层、点事件与远征均涨赛季经验，每月刷新 30 级免费大奖</div>
                    <div class="hairline-bar" style="margin-top:8px"><div class="hairline-fill" style="width:${spPct}%"></div></div>
                    <div class="row-meta" style="margin-top:4px">当前经验 ${sp.currentLevelXp}/${sp.xpPerLevel} EXP</div>
                  </div>
                </div>
                ${sp.rewards
                  .map((r) => {
                    const btn = r.claimed
                      ? `<span style="font-size:11px;color:var(--ui-state-ok);font-weight:600">已领取</span>`
                      : r.claimable
                        ? `<button type="button" class="action-btn is-gold" data-season-claim="${r.level}">领取</button>`
                        : `<span style="font-size:11px;color:var(--ui-text-secondary)">Lv.${r.level} 解锁</span>`;
                    return `
                      <div class="grouped-row ${r.claimable ? "is-highlight" : ""}${this.lastFlashKey === `season:${r.level}` ? " is-just-upgraded" : ""}">
                        <div>
                          <div class="row-title">
                            <span class="floor-code">Lv.${r.level}</span>
                            <span>${esc(r.summary)}</span>
                          </div>
                        </div>
                        <div>${btn}</div>
                      </div>`;
                  })
                  .join("")}
              </div>`
            : `${achWaffleHtml}
              <div class="grouped-list">
                ${sortedAch
                  .map((a) => {
                    const pct = Math.min(100, Math.round((a.progress / Math.max(1, a.target)) * 100));
                    const btn = a.claimed
                      ? `<span style="font-size:11px;color:var(--ui-state-ok);font-weight:600">已达成 +2%</span>`
                      : a.claimable
                        ? `<button type="button" class="action-btn is-gold" data-ach-claim="${a.id}">领取成就</button>`
                        : `<span style="font-size:11px;color:var(--ui-text-secondary)">${a.progress}/${a.target}</span>`;
                    return `
                      <div class="grouped-row ${a.claimable ? "is-highlight" : ""}${this.lastFlashKey === `ach:${a.id}` ? " is-just-upgraded" : ""}">
                        <div style="flex:1;min-width:0">
                          <div class="row-title">
                            <span class="floor-code">${esc(a.category)}</span>
                            <span>${esc(a.name)}</span>
                            <span style="font-size:11px;color:var(--ui-accent-gold)">+${a.points} 积分${a.tickets ? ` +${a.tickets} 扭蛋币` : ""}${a.starCores ? ` +${a.starCores} 星核` : ""}</span>
                          </div>
                          <div class="row-meta">${esc(a.desc)}</div>
                          <div class="hairline-bar" style="margin-top:6px"><div class="hairline-fill" style="width:${pct}%"></div></div>
                        </div>
                        <div>${btn}</div>
                      </div>`;
                  })
                  .join("")}
              </div>`
      }
    `;

    bodyEl.querySelectorAll<HTMLButtonElement>("[data-qtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.sound.playTabSwitch();
        this.questTab = btn.dataset.qtab as QuestTab;
        this.renderPanel();
      });
    });
    bodyEl.querySelector<HTMLElement>("[data-q-checkin]")?.addEventListener("click", (e) => {
      const origin = this.captureAnchorPoint(e.currentTarget as HTMLElement);
      void this.gateway.checkin().then((res) => {
        this.appData = res.data;
        this.sound.playCoin();
        if (!res.alreadyDone) {
          spawnFloatingDelta(this.root, origin, `+${res.awarded} 积分 +1 扭蛋币`, "gold");
          spawnFlyingOrbs(this.root, origin, "[data-hud-points]", 8, "gold");
        }
        this.syncCanvas();
        this.updateHud();
        this.renderPanel();
        this.showToast(
          res.alreadyDone
            ? "今日已签到"
            : `签到成功，获得 ${res.awarded} 积分、1 枚扭蛋币与 120 赛季经验${res.streakBonusMsg ? `（${res.streakBonusMsg}）` : ""}`,
        );
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-season-claim]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const lv = Number(btn.dataset.seasonClaim);
        const origin = this.captureAnchorPoint(btn);
        void this.gateway.claimSeasonReward(lv).then((res) => {
          this.appData = res.data;
          if (res.ok) {
            this.sound.playUpgrade();
            this.triggerRowFlash(`season:${lv}`);
            spawnFloatingDelta(this.root, origin, `通行证 Lv.${lv} 已领`, "gold");
            spawnFlyingOrbs(this.root, origin, "[data-hud-points]", 6, "gold");
          }
          this.syncCanvas();
          this.updateHud();
          this.renderPanel();
          this.showToast(res.message);
        });
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-ach-claim]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const aid = btn.dataset.achClaim!;
        const origin = this.captureAnchorPoint(btn);
        void this.gateway.claimAchievement(aid).then((res) => {
          this.appData = res.data;
          if (res.ok) {
            this.sound.playEvolution();
            this.triggerRowFlash(`ach:${aid}`);
            spawnFloatingDelta(this.root, origin, "永久产速 +2%", "ok");
            spawnFlyingOrbs(this.root, origin, "[data-stat-yield]", 7, "ok");
          }
          this.syncCanvas();
          this.updateHud();
          this.renderPanel();
          this.showToast(res.message);
        });
      });
    });
  }

  private renderCodexPanel(titleEl: HTMLElement, bodyEl: HTMLElement, data: BunkerAppData): void {
    titleEl.innerHTML = `${uiIcon("codex", 16)}<span>超频工牌、芯片套装与极客战报</span>`;
    const oc = this.getOverclock();
    const b = data.bunker;
    if (this.codexTab === "poster") {
      this.posterDataUrl = renderBunkerPosterDataUrl(
        this.canvas.getCanvasElement(),
        data,
        oc,
        fmtTokens(this.ranking?.totalTokens ?? 0),
      );
    }

    const baseFloorYield = b.floors
      .filter((f) => f.unlocked)
      .reduce((sum, f) => sum + f.level * f.yieldPerLevel * (f.milestoneMult ?? 1), 0);
    const floorBonusDelta = Math.max(0, b.hourlyYield - baseFloorYield);
    const finalHourly = Math.round(b.hourlyYield * oc.totalMultiplier);
    const ocBonusDelta = Math.max(0, finalHourly - b.hourlyYield);
    const codexShare = Math.min(floorBonusDelta, Math.round((baseFloorYield * b.codex.permanentBonusPct) / 100));
    const infraBonus = Math.max(0, floorBonusDelta - codexShare);

    const ocRailNodes = OVERCLOCK_TIERS.slice(1).map((t) => ({
      id: `oc-${t.tokens}`,
      shortLabel: fmtTokens(t.tokens),
      title: t.badge,
      target: t.tokens,
      reward: `基础超频 ${t.multiplier}x`,
      status: (oc.personalTokens >= t.tokens ? "claimed" : "locked") as "claimed" | "claimable" | "locked",
    }));
    const ocRailHtml = renderMilestoneRailHtml(
      ocRailNodes,
      oc.personalTokens,
      OVERCLOCK_TIERS[OVERCLOCK_TIERS.length - 1].tokens,
      `个人 7 日算力 ${fmtTokens(oc.personalTokens)} Token`,
      oc.nextTierTokens ? `距「${oc.nextBadgeTitle}」差 ${fmtTokens(Math.max(0, oc.nextTierTokens - oc.personalTokens))}` : "已登顶星际母港传奇",
    );

    const yieldWaterfallHtml = renderYieldWaterfallHtml(
      [
        { id: "base", label: "基础楼层", value: Math.round(baseFloorYield), formattedValue: `+${Math.round(baseFloorYield)}`, detail: "已开挖楼层等级与 5 级质变产速", color: "#d9a44e" },
        { id: "infra", label: "船员科技", value: Math.round(infraBonus), formattedValue: `+${Math.round(infraBonus)}`, detail: "小马派驻、楼层芯片、科技与奇观增幅", color: "#57d68d" },
        { id: "codex", label: "图鉴星核", value: Math.round(codexShare), formattedValue: `+${Math.round(codexShare)}`, detail: `永久图鉴 +${b.codex.permanentBonusPct}% 与星核加成`, color: "#c792ff" },
        { id: "oc", label: "Token超频", value: Math.round(ocBonusDelta), formattedValue: `+${Math.round(ocBonusDelta)}`, detail: `${oc.totalMultiplier}x 纯正向算力倍增`, color: "#5ce6ff" },
        { id: "final", label: "最终时产", value: finalHourly, formattedValue: `+${finalHourly}/时`, detail: "全堡每小时实时产出积分", isTotal: true, color: "#f5ce7d" },
      ],
      "全堡时产算力拆解瀑布图",
      `当前实际时产 +${finalHourly}/时 (悬停柱体查看构成分解)`,
    );

    const crewBonus = b.codex.crewCollected * 3 + (b.codex.crewCollected >= b.codex.crewTotal ? 20 : 0);
    const chipBonusPct = b.codex.chipsCollected * 3 + (b.codex.chipsCollected >= b.codex.chipsTotal ? 20 : 0);
    const vipBonusPct = b.codex.vipsMet * 3 + (b.codex.vipsMet >= b.codex.vipsTotal ? 25 : 0);
    const alchBonusPct = b.alchemy.discoveredCount * 2;
    const metaAuraPct = Math.max(0, b.codex.permanentBonusPct - (crewBonus + chipBonusPct + vipBonusPct + alchBonusPct));
    const totalCollectedItems = b.codex.crewCollected + b.codex.chipsCollected + b.codex.vipsMet + b.alchemy.discoveredCount;
    const totalCatalogItems = b.codex.crewTotal + b.codex.chipsTotal + b.codex.vipsTotal + b.alchemy.totalRecipes;

    const ringSlices = [
      { id: "crew", label: "3A 小马船员", value: b.codex.crewCollected, maxValue: b.codex.crewTotal, countText: `${b.codex.crewCollected}/${b.codex.crewTotal}`, bonusText: `+${crewBonus}%`, color: "#e8b55c" },
      { id: "chips", label: "楼层增益芯片", value: b.codex.chipsCollected, maxValue: b.codex.chipsTotal, countText: `${b.codex.chipsCollected}/${b.codex.chipsTotal}`, bonusText: `+${chipBonusPct}%`, color: "#5ce6ff" },
      { id: "vips", label: "AI 天团访客", value: b.codex.vipsMet, maxValue: b.codex.vipsTotal, countText: `${b.codex.vipsMet}/${b.codex.vipsTotal}`, bonusText: `+${vipBonusPct}%`, color: "#c792ff" },
      { id: "alchemy", label: "B6 炼丹丹方", value: b.alchemy.discoveredCount, maxValue: b.alchemy.totalRecipes, countText: `${b.alchemy.discoveredCount}/${b.alchemy.totalRecipes}`, bonusText: `+${alchBonusPct}%`, color: "#57d68d" },
      ...(metaAuraPct > 0
        ? [{ id: "meta", label: "羁绊成就星核", value: metaAuraPct, maxValue: Math.max(metaAuraPct, 20), countText: `常驻光环`, bonusText: `+${metaAuraPct}%`, color: "#f59e0b" }]
        : []),
    ];

    const codexRingHtml = renderKineticRingHtml(
      ringSlices,
      "常驻图鉴光环",
      `+${b.codex.permanentBonusPct}%`,
      `${totalCollectedItems}/${totalCatalogItems} 项收录`,
    );

    bodyEl.innerHTML = `
      <div class="spring-seg" data-spring-seg="codex">
        <div class="spring-seg-thumb"></div>
        <button type="button" class="spring-seg-btn" data-active="${this.codexTab === "overclock"}" data-xtab="overclock">${uiIcon("bolt", 13)}<span>Token 超频</span></button>
        <button type="button" class="spring-seg-btn" data-active="${this.codexTab === "chips"}" data-xtab="chips">${uiIcon("chip", 13)}<span>芯片与套装 (${b.codex.chipsCollected}/${b.codex.chipsTotal})</span></button>
        <button type="button" class="spring-seg-btn" data-active="${this.codexTab === "collection"}" data-xtab="collection">${uiIcon("star", 13)}<span>图鉴加成 (+${b.codex.permanentBonusPct}%)</span></button>
        <button type="button" class="spring-seg-btn" data-active="${this.codexTab === "poster"}" data-xtab="poster">${uiIcon("poster", 13)}<span>极客战报卡</span></button>
      </div>
      ${
        this.codexTab === "overclock"
          ? `<div class="hairline-ledger">
              <div class="hairline-ledger-cell">
                <span class="hairline-ledger-lbl">荣誉工牌</span>
                <span class="hairline-ledger-val is-gold">${esc(oc.badgeTitle)}</span>
              </div>
              <div class="hairline-ledger-cell">
                <span class="hairline-ledger-lbl">总超频倍率</span>
                <span class="hairline-ledger-val is-cyan">${oc.totalMultiplier}x${oc.chipBonus > 0 ? ` (+${oc.chipBonus}x 芯片)` : ""}</span>
              </div>
              <div class="hairline-ledger-cell">
                <span class="hairline-ledger-lbl">离线蓄能上限</span>
                <span class="hairline-ledger-val">${b.offlineCapHours} 小时</span>
              </div>
            </div>
            ${ocRailHtml}
            ${yieldWaterfallHtml}`
          : this.codexTab === "chips"
            ? `<div class="grouped-list" style="margin-bottom:8px">
                ${b.chipSets
                  .map(
                    (cs) => `
                    <div class="grouped-row ${cs.tier2Active ? "is-highlight" : ""}">
                      <div>
                        <div class="row-title">
                          <span class="floor-code">${esc(cs.name)}</span>
                          <span style="font-size:12px;color:${cs.tier2Active ? "var(--ui-accent-cyan)" : "var(--ui-text-secondary)"}">已插装 ${cs.equippedCount}/4 件</span>
                        </div>
                        <div class="row-meta">${esc(cs.bonusSummary)}</div>
                      </div>
                      <span style="font-size:11px;font-weight:600;color:${cs.tier4Active ? "var(--ui-accent-gold)" : cs.tier2Active ? "var(--ui-state-ok)" : "var(--ui-text-secondary)"}">
                        ${cs.tier4Active ? "4件满共鸣" : cs.tier2Active ? "2件已激活" : "未激活"}
                      </span>
                    </div>`,
                  )
                  .join("")}
              </div>
              <div class="grouped-list">
                ${b.chips
                  .map((ch) => {
                    const forgeBtn =
                      ch.owned && ch.count >= 3
                        ? `<button type="button" class="action-btn is-cyan" style="height:28px;padding:0 8px;font-size:11px" data-chip-forge="${ch.id}">重铸跃升</button>`
                        : "";
                    const btn = !ch.owned
                      ? `<span style="font-size:11px;color:var(--ui-text-secondary)">扭蛋获取</span>`
                      : ch.upgradeCost !== null
                        ? `<button type="button" class="action-btn is-gold" style="height:28px;padding:0 8px;font-size:11px" data-chip-up="${ch.id}" ${data.points >= ch.upgradeCost ? "" : "disabled"}>强化 Lv.${ch.level + 1} (${ch.upgradeCost})</button>`
                        : `<span style="font-size:11px;color:var(--ui-accent-cyan)">满级 Lv.${ch.maxLevel}</span>`;
                    return `
                      <div class="grouped-row ${ch.equippedOn.length > 0 ? "is-highlight" : ""}${this.lastFlashKey === `chip:${ch.id}` ? " is-just-upgraded" : ""}" data-flash-key="chip:${ch.id}">
                        <div>
                          <div class="row-title">
                            <span class="rarity-tag rarity-${ch.rarity}">${ch.rarity}</span>
                            <span>${esc(ch.name)}</span>
                            <span class="floor-code">${esc(ch.setName)}</span>
                            <span style="font-size:11px;color:var(--ui-accent-gold)">${ch.owned ? `Lv.${ch.level}/${ch.maxLevel} (持有 ${ch.count})` : "未拥有"}</span>
                          </div>
                          <div class="row-meta">${esc(ch.effectLabel)}${ch.equippedOn.length > 0 ? `  已装于 ${ch.equippedOn.map((e) => e.floorId.toUpperCase()).join(" ")}` : ""}${ch.count >= 3 ? "  可消耗 2 枚富余芯片重铸更高阶芯片" : ""}</div>
                        </div>
                        <div style="display:flex;gap:5px;align-items:center">${forgeBtn}${btn}</div>
                      </div>`;
                  })
                  .join("")}
              </div>`
          : this.codexTab === "poster"
            ? `<div style="display:flex;flex-direction:column;align-items:center;gap:10px">
                <img src="${this.posterDataUrl}" alt="地堡极客战报海报" style="width:100%;border-radius:8px;border:1px solid var(--ui-border-brass)" />
                <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center">
                  <a href="${this.posterDataUrl}" download="ohlaoma-bunker-${data.day}.png" class="action-btn is-gold" style="text-decoration:none">
                    ${uiIcon("poster", 14)}<span>保存高清 PNG 战报</span>
                  </a>
                  <button type="button" class="action-btn is-cyan" data-copy-poster>
                    ${uiIcon("spark", 14)}<span>复制战报图片发群</span>
                  </button>
                </div>
              </div>`
            : `${codexRingHtml}
              <div class="hairline-ledger">
                <div class="hairline-ledger-cell">
                  <span class="hairline-ledger-lbl">图鉴总收集度</span>
                  <span class="hairline-ledger-val is-gold">${Math.round((totalCollectedItems / Math.max(1, totalCatalogItems)) * 100)}% (${totalCollectedItems}/${totalCatalogItems})</span>
                </div>
                <div class="hairline-ledger-cell">
                  <span class="hairline-ledger-lbl">当前永久常驻光环</span>
                  <span class="hairline-ledger-val is-cyan">+${b.codex.permanentBonusPct}%</span>
                </div>
                <div class="hairline-ledger-cell">
                  <span class="hairline-ledger-lbl">齐套隐藏奖励</span>
                  <span class="hairline-ledger-val is-ok is-compact">马+20% 芯+20% 团+25%</span>
                </div>
              </div>`
      }
    `;

    bodyEl.querySelectorAll<HTMLButtonElement>("[data-xtab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.sound.playTabSwitch();
        this.codexTab = btn.dataset.xtab as CodexTab;
        this.renderPanel();
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-chip-up]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cid = btn.dataset.chipUp!;
        const origin = this.captureAnchorPoint(btn);
        void this.gateway.upgradeChip(cid).then((res) => {
          this.appData = res.data;
          if (res.ok) {
            this.sound.playUpgrade();
            this.triggerRowFlash(`chip:${cid}`);
            const chObj = this.appData.bunker.chips.find((x) => x.id === cid);
            spawnFloatingDelta(this.root, origin, `芯片 Lv.${chObj?.level ?? ""}`, "gold");
            spawnFlyingOrbs(this.root, origin, "[data-stat-yield]", 5, "gold");
          }
          this.syncCanvas();
          this.updateHud();
          this.renderPanel();
          this.showToast(res.message);
        });
      });
    });
    bodyEl.querySelectorAll<HTMLButtonElement>("[data-chip-forge]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cid = btn.dataset.chipForge!;
        const origin = this.captureAnchorPoint(btn);
        void this.gateway.forgeChip(cid).then((res) => {
          this.appData = res.data;
          if (res.ok) {
            this.sound.playAlchemy();
            this.triggerRowFlash(`chip:${cid}`);
            spawnFloatingDelta(this.root, origin, "高阶芯片重铸成功", "cyan");
            spawnFlyingOrbs(this.root, origin, "[data-stat-yield]", 7, "cyan");
          }
          this.syncCanvas();
          this.updateHud();
          this.renderPanel();
          this.showToast(res.message);
        });
      });
    });
    bodyEl.querySelector("[data-copy-poster]")?.addEventListener("click", () => {
      void fetch(this.posterDataUrl)
        .then((r) => r.blob())
        .then(async (blob) => {
          if (navigator.clipboard && typeof ClipboardItem !== "undefined") {
            await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
            this.showToast("高清极客战报已复制，可直接粘贴到聊天群分享");
          } else {
            this.showToast("请点击左侧保存高清 PNG 战报");
          }
        })
        .catch(() => this.showToast("请点击左侧保存高清 PNG 战报"));
    });
  }

  private maybeStartFirstTimeTutorial(): void {
    const params = new URLSearchParams(window.location.search);
    if (params.get("test") === "1") return;
    try {
      if (window.localStorage.getItem(TUTORIAL_KEY) === "done") return;
    } catch {
      return;
    }
    window.setTimeout(() => {
      if (this.activePanel === "none" && this.tutorialStep < 0) {
        this.startTutorial(0);
      }
    }, 600);
  }

  private startTutorial(step = 0): void {
    this.tutorialStep = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, step));
    this.renderTutorial();
  }

  private finishTutorial(showGreeting = true): void {
    this.tutorialStep = -1;
    this.clearTutorialHighlights();
    const card = this.root.querySelector<HTMLElement>("[data-tour-card]");
    if (card) card.hidden = true;
    try {
      window.localStorage.setItem(TUTORIAL_KEY, "done");
    } catch {
      // ignore storage errors
    }
    if (showGreeting) {
      this.sound.playCoin();
      this.showToast("新手引导完成，祝堡主早日掘穿 B10 冲刺星际母港");
    }
  }

  private clearTutorialHighlights(): void {
    this.root.querySelectorAll(".is-tour-highlight").forEach((el) => el.classList.remove("is-tour-highlight"));
  }

  private renderTutorial(): void {
    const card = this.root.querySelector<HTMLElement>("[data-tour-card]");
    if (!card) return;
    this.clearTutorialHighlights();
    if (this.tutorialStep < 0 || this.tutorialStep >= TUTORIAL_STEPS.length) {
      card.hidden = true;
      return;
    }
    const step = TUTORIAL_STEPS[this.tutorialStep];
    const isLast = this.tutorialStep === TUTORIAL_STEPS.length - 1;
    card.hidden = false;
    card.classList.toggle("is-top", step.position === "top");
    card.classList.toggle("is-bottom", step.position === "bottom");

    if (step.target) {
      this.root.querySelector(step.target)?.classList.add("is-tour-highlight");
    }

    card.innerHTML = `
      <div class="tour-head">
        <div class="mascot-avatar" style="width:36px;height:36px;flex-shrink:0">${COW_BOSS_MASCOT_SVG}</div>
        <div class="tour-title">${esc(step.title)}</div>
        <span class="tour-step-pill">${this.tutorialStep + 1} / ${TUTORIAL_STEPS.length}</span>
      </div>
      <div class="tour-body">${esc(step.body)}</div>
      <div class="tour-tip">${esc(step.tip)}</div>
      <div class="tour-actions">
        <button type="button" class="action-btn is-ghost" data-tour-skip>跳过引导</button>
        <div style="display:flex;gap:6px">
          ${this.tutorialStep > 0 ? `<button type="button" class="action-btn is-ghost" data-tour-prev>上一步</button>` : ""}
          <button type="button" class="action-btn is-gold" data-tour-next>${isLast ? "开始经营地堡" : "下一步"}</button>
        </div>
      </div>
    `;

    card.querySelector("[data-tour-skip]")?.addEventListener("click", () => this.finishTutorial(false));
    card.querySelector("[data-tour-prev]")?.addEventListener("click", () => {
      this.sound.playClick();
      this.startTutorial(this.tutorialStep - 1);
    });
    card.querySelector("[data-tour-next]")?.addEventListener("click", () => {
      this.sound.playClick();
      if (isLast) this.finishTutorial(true);
      else this.startTutorial(this.tutorialStep + 1);
    });
  }

  private maybeShowWelcomeReport(): void {
    const params = new URLSearchParams(window.location.search);
    if (params.get("test") === "1" || !this.appData) return;
    try {
      if (window.localStorage.getItem(TUTORIAL_KEY) !== "done") return;
      if (window.sessionStorage.getItem("oh_haolema_welcome_seen") === "1") return;
    } catch {
      return;
    }
    const b = this.appData.bunker;
    if (b.pendingCollect < 15 && b.expeditions.readyCount <= 0) return;
    window.setTimeout(() => {
      if (this.activePanel === "none" && this.tutorialStep < 0) {
        this.openWelcomeReport();
      }
    }, 420);
  }

  private openWelcomeReport(): void {
    const data = this.appData;
    const backdrop = this.root.querySelector<HTMLElement>("[data-welcome-backdrop]");
    const card = this.root.querySelector<HTMLElement>("[data-welcome-card]");
    if (!data || !backdrop || !card) return;
    const b = data.bunker;
    const oc = this.getOverclock();
    const readyExps = b.expeditions.active.filter((a) => a.ready);
    const qc = this.getQuestClaimCounts(data);
    const unchecked = qc.daily > 0;
    const todoCount = qc.total;
    const favVip = this.ranking?.favoriteVipId ? b.vips.find((v) => v.id === this.ranking?.favoriteVipId) : null;

    card.innerHTML = `
      <div class="welcome-head">
        <div class="welcome-title">${uiIcon("crate", 17)}<span>值守归来战报</span></div>
        <span class="floor-code">${esc(b.deepestCode)}  ${esc(b.prestige.eraTitle)}</span>
      </div>
      <div class="hairline-ledger">
        <div class="hairline-ledger-cell">
          <span class="hairline-ledger-lbl">离线已蓄能</span>
          <span class="hairline-ledger-val is-gold">+${b.pendingCollect}</span>
        </div>
        <div class="hairline-ledger-cell">
          <span class="hairline-ledger-lbl">算力超频倍率</span>
          <span class="hairline-ledger-val is-cyan">${oc.totalMultiplier}x</span>
        </div>
        <div class="hairline-ledger-cell">
          <span class="hairline-ledger-lbl">返航远征 / 待办</span>
          <span class="hairline-ledger-val is-ok">${readyExps.length} 队 / ${todoCount} 项</span>
        </div>
      </div>
      ${
        favVip
          ? `<div class="welcome-model-bar">
              <span>主力 API 模型 <strong>${esc(this.ranking?.favoriteModelFamily || this.ranking?.personalTopModel || "")}</strong></span>
              <span style="color:#ffe49c;font-weight:600">「${esc(favVip.name)}」+50% 礼盒与双倍羁绊</span>
            </div>`
          : ""
      }
      <div class="row-meta" style="line-height:1.55">
        离线蓄能上限 ${b.offlineCapHours} 小时；当前全堡实时时产 +${Math.round(b.hourlyYield * oc.totalMultiplier)}/时${unchecked ? "，今日连签待打卡" : ""}。
      </div>
      <div class="welcome-actions">
        <button type="button" class="action-btn is-ghost" data-welcome-dismiss>稍后再收</button>
        <button type="button" class="action-btn is-gold" data-welcome-claim-all ${b.pendingCollect <= 0 && readyExps.length === 0 ? "disabled" : ""}>
          ${uiIcon("spark", 14)}<span>${readyExps.length > 0 ? `一键全收产出与 ${readyExps.length} 队远征` : `一键收取 +${b.pendingCollect} 积分`}</span>
        </button>
      </div>
    `;

    backdrop.classList.remove("is-closing");
    backdrop.hidden = false;
    this.welcomeReportVisible = true;
    try {
      window.sessionStorage.setItem("oh_haolema_welcome_seen", "1");
    } catch {
      // ignore storage errors
    }

    card.querySelector("[data-welcome-dismiss]")?.addEventListener("click", () => {
      this.sound.playClick();
      this.closeWelcomeReport();
    });
    card.querySelector<HTMLElement>("[data-welcome-claim-all]")?.addEventListener("click", (e) => {
      const origin = this.captureAnchorPoint(e.currentTarget as HTMLElement);
      void this.handleWelcomeClaimAll(origin);
    });
  }

  private closeWelcomeReport(): void {
    const backdrop = this.root.querySelector<HTMLElement>("[data-welcome-backdrop]");
    if (!backdrop || backdrop.hidden) {
      this.welcomeReportVisible = false;
      return;
    }
    this.welcomeReportVisible = false;
    backdrop.classList.add("is-closing");
    window.setTimeout(() => {
      backdrop.hidden = true;
      backdrop.classList.remove("is-closing");
    }, 160);
  }

  private async handleWelcomeClaimAll(origin: { x: number; y: number } | null): Promise<void> {
    if (this.busyAction || !this.appData) return;
    this.busyAction = true;
    let totalCollected = 0;
    let claimedExps = 0;
    try {
      if (this.appData.bunker.pendingCollect > 0) {
        const res = await this.gateway.collectIdle();
        this.appData = res.data;
        totalCollected += res.collected;
      }
      const readyIds = this.appData.bunker.expeditions.active.filter((a) => a.ready).map((a) => a.id);
      for (const eid of readyIds) {
        const r = await this.gateway.claimExpedition(eid);
        this.appData = r.data;
        if (r.ok) claimedExps += 1;
      }
      this.closeWelcomeReport();
      this.syncCanvas();
      this.updateHud();
      if (totalCollected > 0 || claimedExps > 0) {
        this.sound.playEvolution();
        this.canvas.celebrateFloor("b1", "早班值守产出全数入库", "#ffd866", "milestone");
        spawnFloatingDelta(
          this.root,
          origin,
          `+${totalCollected} 积分${claimedExps > 0 ? `  ${claimedExps} 队远征` : ""}`,
          "gold",
        );
        spawnFlyingOrbs(this.root, origin, "[data-hud-points]", 10, "gold");
        showEvolutionRibbon(
          this.root,
          "值守入库",
          `已全数收取 +${totalCollected} 离线积分`,
          claimedExps > 0 ? `同步开启 ${claimedExps} 队远征战利品箱` : "欢迎堡主归位",
          "gold",
        );
      }
    } finally {
      this.busyAction = false;
    }
  }

  private showToast(msg: string): void {
    const el = this.root.querySelector<HTMLElement>("[data-toast]")!;
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    if (this.toastLeaveTimer) window.clearTimeout(this.toastLeaveTimer);
    el.classList.remove("is-leaving");
    el.textContent = msg;
    el.hidden = false;
    el.style.animation = "none";
    void el.offsetWidth;
    el.style.animation = "";
    this.toastLeaveTimer = window.setTimeout(() => {
      el.classList.add("is-leaving");
    }, 2750);
    this.toastTimer = window.setTimeout(() => {
      el.hidden = true;
      el.classList.remove("is-leaving");
    }, 2980);
  }
}

const mount = document.querySelector<HTMLElement>("#bunker-app");
if (mount) {
  new BunkerGameApp(mount);
}
