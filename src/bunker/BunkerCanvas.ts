import { BunkerResidentManager } from "./bunkerResidents";
import type {
  AiVipState,
  BunkerEventKind,
  BunkerFloorState,
  CrewMemberState,
  FloorId,
  UndergroundFloorId,
} from "./types";

/** Unified UE5 Modular Bunker Architectural Spec (Zero-Stretch 2.45:1 Native Aspect) */
export const WORLD_W = 1440;
export const SURFACE_H = 186;
export const SHAFT_X = 88;
export const SHAFT_W = 152;
export const ROOM_X = 252;
export const ROOM_W = 1096;
export const ROOM_H = 446; // 1096 / 446 = 2.457:1 matching 1440x592 (2.432:1) — ZERO distortion!
export const GIRDER_H = 18;
export const FLOOR_STRIDE = ROOM_H + GIRDER_H; // 464px per floor

export const UNDERGROUND_FLOORS: UndergroundFloorId[] = [
  "b1", "b2", "b3", "b4", "b5", "b6", "b7", "b8", "b9", "b10",
];
export const ALL_FLOORS: FloorId[] = ["surface", ...UNDERGROUND_FLOORS];
export const WORLD_H = SURFACE_H + UNDERGROUND_FLOORS.length * FLOOR_STRIDE + 80;

export interface FloorRect {
  id: FloorId;
  x: number;
  y: number;
  w: number;
  h: number;
  baselineY: number;
  elevatorY: number;
}

export const FLOOR_RECTS: Record<FloorId, FloorRect> = (() => {
  const map = {} as Record<FloorId, FloorRect>;
  map.surface = {
    id: "surface",
    x: ROOM_X,
    y: 8,
    w: ROOM_W,
    h: SURFACE_H - 14,
    baselineY: SURFACE_H - 20,
    elevatorY: 150,
  };
  UNDERGROUND_FLOORS.forEach((id, i) => {
    const top = SURFACE_H + i * FLOOR_STRIDE;
    map[id] = {
      id,
      x: ROOM_X,
      y: top,
      w: ROOM_W,
      h: ROOM_H,
      baselineY: top + ROOM_H - 22,
      elevatorY: top + ROOM_H * 0.56,
    };
  });
  return map;
})();

const FLOOR_BASELINES = UNDERGROUND_FLOORS.reduce(
  (acc, id) => {
    acc[id] = FLOOR_RECTS[id].baselineY;
    return acc;
  },
  {} as Record<UndergroundFloorId, number>,
);

const FLOOR_ELEVATOR_YS = UNDERGROUND_FLOORS.reduce(
  (acc, id) => {
    acc[id] = FLOOR_RECTS[id].elevatorY;
    return acc;
  },
  {} as Record<UndergroundFloorId, number>,
);

interface ActiveEventBubble {
  id: number;
  floorId: UndergroundFloorId;
  kind: BunkerEventKind;
  x: number;
  y: number;
  label: string;
  rewardText: string;
  expiresAt: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: "spark" | "steam" | "dust";
}

interface Floater {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface BunkerCanvasCallbacks {
  onSelectFloor: (floorId: FloorId) => void;
  onTriggerEvent: (kind: BunkerEventKind, x: number, y: number) => void;
  onClickBoss: (hits: number) => void;
  onClickGacha: () => void;
  onGreetVip: (vipId: string, fromInvite: boolean, x: number, y: number) => void;
}

type RoomKey = "surface" | "shaft" | "b1" | "b2" | "b3" | "deep";

function assetUrl(rel: string): string {
  const base = (import.meta.env?.BASE_URL || "/").replace(/\/?$/, "/");
  return `${base}assets/${rel.replace(/^\/+/, "")}`;
}

function loadImg(rel: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`failed to load ${rel}`));
    img.src = assetUrl(rel);
  });
}

function bakeWarmElevatorCage(img: HTMLImageElement): HTMLCanvasElement {
  const off = document.createElement("canvas");
  off.width = img.width;
  off.height = img.height;
  const octx = off.getContext("2d");
  if (!octx) return off;
  octx.drawImage(img, 0, 0);
  octx.globalCompositeOperation = "multiply";
  octx.fillStyle = "#d8b890";
  octx.fillRect(0, 0, off.width, off.height);
  octx.globalCompositeOperation = "destination-in";
  octx.drawImage(img, 0, 0);
  octx.globalCompositeOperation = "source-over";
  return off;
}

export class BunkerCanvas {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly residents = new BunkerResidentManager();

  private rooms: Partial<Record<RoomKey, HTMLImageElement>> = {};
  private elevatorCageImg: HTMLCanvasElement | HTMLImageElement | null = null;
  private ready = false;
  private destroyed = false;
  private paused = false;
  private raf = 0;
  private lastNow = 0;
  private tick = 0;

  private floors: BunkerFloorState[] = [];
  private vipsCatalog: AiVipState[] = [];
  private selectedFloor: FloorId | null = null;
  private hoveredFloor: FloorId | null = null;
  private totalTokens = 1_000_000;
  private overclockMult = 1.0;

  // Smooth vertical Fallout Shelter camera (edge-to-edge active bunker framing: SHAFT_X..ROOM_X+ROOM_W)
  private zoom = 1.0;
  private targetZoom = 1.0;
  private camX = 718;
  private camY = 435;
  private targetCamX = 718;
  private targetCamY = 435;

  private activePointers = new Map<number, { x: number; y: number }>();
  private pinchStartDist = 0;
  private pinchStartZoom = 1.0;
  private dragging = false;
  private dragMoved = false;
  private dragPointerType = "mouse";
  private dragStartX = 0;
  private dragStartY = 0;
  private dragCamStartX = 0;
  private dragCamStartY = 0;

  private elevatorY = FLOOR_RECTS.b1.elevatorY;
  private elevatorTargetY = FLOOR_RECTS.b1.elevatorY;
  private elevatorWait = 1.6;

  private bossHits = 0;
  private bossFlashUntil = 0;
  private events: ActiveEventBubble[] = [];
  private nextEventId = 1;
  private nextEventAt = 2.4;
  private nextVipAt = 22.0;
  private particles: Particle[] = [];
  private floaters: Floater[] = [];
  private resizeObserver?: ResizeObserver;

  constructor(
    private readonly host: HTMLElement,
    private readonly callbacks: BunkerCanvasCallbacks,
  ) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "bunker-canvas";
    this.canvas.setAttribute("aria-label", "OH! 薅乐马 3A 多层地下算力地堡");
    this.host.append(this.canvas);
    this.ctx = this.canvas.getContext("2d")!;

    this.initAmbientDust();
    this.bindEvents();
    this.resize();
    void this.loadModularAssets();
    this.startLoop();
  }

  private async loadModularAssets(): Promise<void> {
    const roomSpecs: Array<[RoomKey, string]> = [
      ["surface", "bunker-aaa/room-surface.webp"],
      ["shaft", "bunker-aaa/shaft-tile.webp"],
      ["b1", "bunker-aaa/room-b1.webp"],
      ["b2", "bunker-aaa/room-b2.webp"],
      ["b3", "bunker-aaa/room-b3.webp"],
      ["deep", "bunker-aaa/room-deep.webp"],
    ];

    await Promise.all([
      ...roomSpecs.map(async ([k, rel]) => {
        try {
          this.rooms[k] = await loadImg(rel);
        } catch {
          // ignore individual fallback
        }
      }),
      loadImg("bunker-aaa/props/elevator-cage.webp")
        .then((img) => {
          this.elevatorCageImg = bakeWarmElevatorCage(img);
        })
        .catch(() => undefined),
      loadImg("bunker-aaa/residents-3a.webp")
        .then((img) => this.residents.setCrewAtlas(img))
        .catch(() => undefined),
      loadImg("bunker-aaa/ai-squad-3a.webp")
        .then((img) => this.residents.setVipAtlas(img))
        .catch(() => undefined),
    ]);
    if (!this.destroyed) {
      this.ready = Boolean(this.rooms.b1 && this.rooms.b2);
    }
  }

  private initAmbientDust(): void {
    for (let i = 0; i < 46; i += 1) {
      this.particles.push({
        x: ROOM_X + Math.random() * ROOM_W,
        y: SURFACE_H + Math.random() * 1650,
        vx: (Math.random() - 0.5) * 7,
        vy: -3 - Math.random() * 5,
        r: 1.2 + Math.random() * 1.8,
        color: "#ffe3a3",
        alpha: 0.18 + Math.random() * 0.28,
        life: 999,
        maxLife: 999,
        kind: "dust",
      });
    }
  }

  private bindEvents(): void {
    this.canvas.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("pointercancel", this.onPointerCancel);
    this.canvas.addEventListener("wheel", this.onWheel, { passive: false });
    document.addEventListener("visibilitychange", this.onVisibility);

    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.host);
    }
  }

  destroy(): void {
    this.destroyed = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    window.removeEventListener("pointercancel", this.onPointerCancel);
    this.canvas.removeEventListener("wheel", this.onWheel);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.resizeObserver?.disconnect();
    this.canvas.remove();
  }

  private onVisibility = (): void => {
    this.paused = document.hidden;
    if (!this.paused) this.lastNow = performance.now();
  };

  setState(
    floors: BunkerFloorState[],
    crew: CrewMemberState[],
    vips: AiVipState[],
    totalTokens: number,
    overclockMult: number,
  ): void {
    this.floors = floors;
    this.vipsCatalog = vips;
    this.totalTokens = totalTokens;
    this.overclockMult = overclockMult;
    const unlocked = UNDERGROUND_FLOORS.filter((id) => this.isFloorUnlocked(id));
    this.residents.syncCrew(crew, unlocked, FLOOR_BASELINES);
  }

  setSelectedFloor(floorId: FloorId | null): void {
    this.selectedFloor = floorId;
    if (floorId && this.isFloorUnlocked(floorId)) {
      this.elevatorTargetY = FLOOR_RECTS[floorId].elevatorY;
      this.elevatorWait = 3.5;
    }
  }

  focusFloor(floorId: FloorId): void {
    const r = FLOOR_RECTS[floorId];
    this.selectedFloor = floorId;
    if (this.isFloorUnlocked(floorId)) {
      this.elevatorTargetY = r.elevatorY;
      this.elevatorWait = 4.0;
    }
    this.targetCamX = 718;
    this.targetCamY = r.y + r.h * 0.5;
    this.clampCamera();
  }

  adjustZoom(delta: number): void {
    this.targetZoom = Math.max(0.68, Math.min(2.0, Number((this.targetZoom + delta).toFixed(2))));
    this.clampCamera();
  }

  resetCamera(): void {
    this.targetZoom = 1.0;
    this.targetCamX = 718;
    this.targetCamY = 435;
    this.clampCamera();
  }

  celebrateFloor(floorId: FloorId, text: string, color = "#ffd966"): void {
    const r = FLOOR_RECTS[floorId];
    const cx = r.x + r.w * 0.5;
    const cy = r.y + r.h * 0.5;
    this.spawnBurst(cx, cy, color, 28);
    this.floaters.push({ x: cx, y: cy - 16, vy: -38, text, color, life: 1.9, maxLife: 1.9 });
    this.elevatorTargetY = r.elevatorY;
    this.elevatorWait = 3.2;
  }

  spawnFloater(x: number, y: number, text: string, color = "#ffe07d"): void {
    this.spawnBurst(x, y, color, 16);
    this.floaters.push({ x, y: y - 14, vy: -34, text, color, life: 1.6, maxLife: 1.6 });
  }

  summonAiVip(vipId?: string, fromInvite = false, forcedFloor?: UndergroundFloorId): AiVipState | null {
    if (this.vipsCatalog.length === 0) return null;
    const pick =
      (vipId ? this.vipsCatalog.find((v) => v.id === vipId) : null) ??
      this.vipsCatalog[Math.floor(Math.random() * this.vipsCatalog.length)];
    const unlocked = UNDERGROUND_FLOORS.filter((id) => this.isFloorUnlocked(id));
    const targetFloor =
      forcedFloor && unlocked.includes(forcedFloor)
        ? forcedFloor
        : unlocked[Math.floor(Math.random() * unlocked.length)] ?? "b1";
    this.residents.spawnAiVip(pick, targetFloor, FLOOR_BASELINES, fromInvite);
    this.elevatorTargetY = FLOOR_RECTS[targetFloor].elevatorY;
    this.elevatorWait = 3.5;
    if (fromInvite) {
      this.focusFloor(targetFloor);
    }
    return pick;
  }

  forceSpawnEvent(): void {
    this.spawnRandomEvent();
  }

  getDebugSnapshot(): {
    ready: boolean;
    modularReady: boolean;
    residentCount: number;
    hasActiveVip: boolean;
    activeVipName: string;
    elevatorY: number;
    activeEvents: number;
    zoom: number;
    camY: number;
  } {
    return {
      ready: this.ready,
      modularReady: this.ready && this.residents.hasAtlases() && Boolean(this.elevatorCageImg),
      residentCount: this.residents.list.length,
      hasActiveVip: Boolean(this.residents.activeVip),
      activeVipName: this.residents.activeVip?.vip.name ?? "",
      elevatorY: Math.round(this.elevatorY),
      activeEvents: this.events.length,
      zoom: Number(this.zoom.toFixed(2)),
      camY: Math.round(this.camY),
    };
  }

  private isFloorUnlocked(id: FloorId): boolean {
    const f = this.floors.find((x) => x.id === id);
    return f ? f.unlocked : id === "surface" || id === "b1" || id === "b2";
  }

  private getFloor(id: FloorId): BunkerFloorState | undefined {
    return this.floors.find((x) => x.id === id);
  }

  /** How far down the user can scroll: deepest unlocked floor + 2 preview locked strata below! */
  private maxVisibleWorldY(): number {
    let deepestIdx = 1; // b2
    UNDERGROUND_FLOORS.forEach((id, idx) => {
      if (this.isFloorUnlocked(id)) deepestIdx = idx;
    });
    const showIdx = Math.min(UNDERGROUND_FLOORS.length - 1, deepestIdx + 2);
    return SURFACE_H + (showIdx + 1) * FLOOR_STRIDE + 90;
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i += 1) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.35;
      const spd = 50 + Math.random() * 125;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 28,
        r: 2.2 + Math.random() * 2.8,
        color,
        alpha: 1,
        life: 0.7 + Math.random() * 0.45,
        maxLife: 1.15,
        kind: "spark",
      });
    }
  }

  private resize(): void {
    const rect = this.host.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.round(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.round(rect.height * dpr));
    this.clampCamera();
  }

  private getTransform(): { scale: number; offsetX: number; offsetY: number; cssW: number; cssH: number } {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = this.canvas.width / dpr;
    const cssH = this.canvas.height / dpr;
    // Frame active bunker edge-to-edge (SHAFT_X..ROOM_X+ROOM_W = 1260w) so embedded iframes & laptops feel big & crisp!
    const baseScale = cssW < 760 ? Math.max(cssW / 700, 0.56) : cssW / 1284;
    const scale = baseScale * this.zoom;
    const offsetX = cssW / 2 - this.camX * scale;
    const offsetY = cssH / 2 - this.camY * scale;
    return { scale, offsetX, offsetY, cssW, cssH };
  }

  private screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const t = this.getTransform();
    return { x: (sx - t.offsetX) / t.scale, y: (sy - t.offsetY) / t.scale };
  }

  private clampCamera(): void {
    const t = this.getTransform();
    const halfW = t.cssW / (2 * t.scale);
    const halfH = t.cssH / (2 * t.scale);
    const maxY = this.maxVisibleWorldY();
    const minWorldX = SHAFT_X - 18;
    const maxWorldX = ROOM_X + ROOM_W + 18;
    const activeW = maxWorldX - minWorldX;

    if (halfW * 2 >= activeW) {
      this.targetCamX = (minWorldX + maxWorldX) / 2;
    } else {
      this.targetCamX = Math.max(minWorldX + halfW, Math.min(maxWorldX - halfW, this.targetCamX));
    }

    if (halfH * 2 >= maxY) {
      this.targetCamY = maxY / 2;
    } else {
      this.targetCamY = Math.max(halfH, Math.min(maxY - halfH, this.targetCamY));
    }
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.activePointers.size === 2) {
      const pts = [...this.activePointers.values()];
      this.pinchStartDist = Math.max(20, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      this.pinchStartZoom = this.targetZoom;
      this.dragMoved = true;
      this.dragging = false;
      return;
    }
    this.dragging = true;
    this.dragMoved = false;
    this.dragPointerType = e.pointerType || "mouse";
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragCamStartX = this.targetCamX;
    this.dragCamStartY = this.targetCamY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (this.activePointers.size === 2 && this.pinchStartDist > 0) {
      const pts = [...this.activePointers.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const nextZoom = this.pinchStartZoom * (dist / this.pinchStartDist);
      this.targetZoom = Math.max(0.68, Math.min(2.0, Number(nextZoom.toFixed(2))));
      this.clampCamera();
      return;
    }
    const world = this.screenToWorld(e.clientX, e.clientY);
    if (this.dragging) {
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      const tapThreshold = this.dragPointerType === "touch" ? 11 : 5;
      if (Math.hypot(dx, dy) > tapThreshold) this.dragMoved = true;
      const t = this.getTransform();
      this.targetCamX = this.dragCamStartX - dx / t.scale;
      this.targetCamY = this.dragCamStartY - dy / t.scale;
      this.clampCamera();
      this.canvas.style.cursor = "grabbing";
      return;
    }

    if (this.residents.hitTestVip(world.x, world.y)) {
      this.canvas.style.cursor = "pointer";
      return;
    }
    for (const ev of this.events) {
      if (Math.hypot(world.x - ev.x, world.y - ev.y) <= 42) {
        this.canvas.style.cursor = "pointer";
        return;
      }
    }

    let hit: FloorId | null = null;
    for (const id of ALL_FLOORS) {
      const r = FLOOR_RECTS[id];
      if (world.x >= r.x && world.x <= r.x + r.w && world.y >= r.y && world.y <= r.y + r.h) {
        hit = id;
        break;
      }
    }
    this.hoveredFloor = hit;
    this.canvas.style.cursor = hit ? "pointer" : "grab";
  };

  private onPointerCancel = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) this.pinchStartDist = 0;
    if (this.activePointers.size === 0) this.dragging = false;
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) this.pinchStartDist = 0;
    if (!this.dragging) return;
    this.dragging = false;
    this.canvas.style.cursor = "grab";
    if (this.dragMoved) return;

    const world = this.screenToWorld(e.clientX, e.clientY);

    // 1. Active AI Squad VIP click!
    const vipHit = this.residents.hitTestVip(world.x, world.y);
    if (vipHit) {
      const { vip, fromInvite, x, y } = vipHit;
      this.residents.dismissVip();
      this.callbacks.onGreetVip(vip.id, fromInvite, x, y - 64);
      return;
    }

    // 2. Survival event bubble click
    for (let i = this.events.length - 1; i >= 0; i -= 1) {
      const ev = this.events[i];
      if (Math.hypot(world.x - ev.x, world.y - ev.y) <= 44) {
        this.events.splice(i, 1);
        this.callbacks.onTriggerEvent(ev.kind, ev.x, ev.y);
        return;
      }
    }

    // 3. B1 Cow Boss executive desk click (aligned to Bay 1 in native UE5 room-b1.webp)
    if (this.isFloorUnlocked("b1")) {
      const b1 = FLOOR_RECTS.b1;
      if (world.x >= 425 && world.x <= 665 && world.y >= b1.y + 150 && world.y <= b1.y + 390) {
        this.bossHits += 1;
        this.bossFlashUntil = this.tick + 0.5;
        this.spawnFloater(548, b1.y + 185, this.bossHits >= 10 ? "牛老板巡检满分" : `汇报 ${this.bossHits}/10`, "#ffe06b");
        this.callbacks.onClickBoss(this.bossHits);
        return;
      }
    }

    // 4. B3 Capsule Gacha Machine click (aligned to left bay in native UE5 room-b3.webp)
    if (this.isFloorUnlocked("b3")) {
      const b3 = FLOOR_RECTS.b3;
      if (world.x >= 460 && world.x <= 590 && world.y >= b3.y + 165 && world.y <= b3.y + 395) {
        this.callbacks.onClickGacha();
        return;
      }
    }

    // 5. Floor selection
    for (const id of ALL_FLOORS) {
      const r = FLOOR_RECTS[id];
      if (world.x >= r.x && world.x <= r.x + r.w && world.y >= r.y && world.y <= r.y + r.h) {
        this.selectedFloor = id;
        if (this.isFloorUnlocked(id)) {
          this.elevatorTargetY = r.elevatorY;
          this.elevatorWait = 3.5;
        }
        this.callbacks.onSelectFloor(id);
        return;
      }
    }
  };

  private onWheel = (e: WheelEvent): void => {
    e.preventDefault();
    if (e.ctrlKey) {
      this.adjustZoom(e.deltaY > 0 ? -0.12 : 0.12);
    } else {
      this.targetCamY += e.deltaY * 0.85;
      this.clampCamera();
    }
  };

  private startLoop(): void {
    this.lastNow = performance.now();
    const step = (now: number) => {
      if (this.destroyed) return;
      this.raf = requestAnimationFrame(step);
      if (this.paused) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastNow) / 1000));
      this.lastNow = now;
      this.update(dt);
      this.render();
    };
    this.raf = requestAnimationFrame(step);
  }

  private update(dt: number): void {
    this.tick += dt;
    this.zoom += (this.targetZoom - this.zoom) * Math.min(1, dt * 10);
    this.camX += (this.targetCamX - this.camX) * Math.min(1, dt * 11);
    this.camY += (this.targetCamY - this.camY) * Math.min(1, dt * 11);

    const unlocked = UNDERGROUND_FLOORS.filter((id) => this.isFloorUnlocked(id));
    const { requestedFloor } = this.residents.update(dt, unlocked, this.elevatorY, FLOOR_ELEVATOR_YS, FLOOR_BASELINES);

    if (requestedFloor) {
      this.elevatorTargetY = FLOOR_RECTS[requestedFloor].elevatorY;
      this.elevatorWait = 0.8;
    }

    const eDiff = this.elevatorTargetY - this.elevatorY;
    if (Math.abs(eDiff) > 2) {
      this.elevatorY += Math.sign(eDiff) * Math.min(Math.abs(eDiff), 185 * dt);
    } else {
      this.elevatorWait -= dt;
      if (this.elevatorWait <= 0 && !requestedFloor && unlocked.length > 0) {
        const pick = unlocked[Math.floor(Math.random() * unlocked.length)];
        this.elevatorTargetY = FLOOR_RECTS[pick].elevatorY;
        this.elevatorWait = 2.8 + Math.random() * 2.5;
      }
    }

    // Spawn floor-native subtle steam wisps (B2/B5 coolant valves, B3 tea kettle) & B4 drill sparks
    if (Math.random() < dt * 3.2) {
      for (const id of ["b2", "b5", "b8"] as UndergroundFloorId[]) {
        if (!this.isFloorUnlocked(id)) continue;
        const r = FLOOR_RECTS[id];
        this.particles.push({
          x: ROOM_X + ROOM_W * (0.68 + Math.random() * 0.14),
          y: r.y + 185,
          vx: (Math.random() - 0.5) * 10,
          vy: -18 - Math.random() * 14,
          r: 5 + Math.random() * 7,
          color: id === "b5" ? "#a6f0ff" : "#d6eff5",
          alpha: 0.14,
          life: 1.4,
          maxLife: 1.4,
          kind: "steam",
        });
      }
      if (this.isFloorUnlocked("b3")) {
        const r = FLOOR_RECTS.b3;
        this.particles.push({
          x: ROOM_X + ROOM_W * 0.525,
          y: r.y + 236,
          vx: (Math.random() - 0.5) * 6,
          vy: -14 - Math.random() * 10,
          r: 3.5 + Math.random() * 4,
          color: "#fff1d8",
          alpha: 0.14,
          life: 1.2,
          maxLife: 1.2,
          kind: "steam",
        });
      }
      for (const deepId of ["b4", "b7", "b9"] as UndergroundFloorId[]) {
        if (!this.isFloorUnlocked(deepId)) continue;
        const r = FLOOR_RECTS[deepId];
        this.particles.push({
          x: ROOM_X + ROOM_W * 0.53,
          y: r.y + 258,
          vx: 35 + Math.random() * 55,
          vy: -45 - Math.random() * 35,
          r: 1.8 + Math.random() * 1.4,
          color: deepId === "b7" ? "#d996ff" : "#ffd36e",
          alpha: 0.9,
          life: 0.55,
          maxLife: 0.55,
          kind: "spark",
        });
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === "dust") {
        if (p.y < SURFACE_H) p.y = SURFACE_H + 1650;
        if (p.x < ROOM_X) p.x = ROOM_X + ROOM_W;
        if (p.x > ROOM_X + ROOM_W) p.x = ROOM_X;
      } else {
        if (p.kind === "spark") p.vy += 175 * dt;
        if (p.kind === "steam") p.r += 4.5 * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
    }

    for (let i = this.floaters.length - 1; i >= 0; i -= 1) {
      const f = this.floaters[i];
      f.y += f.vy * dt;
      f.life -= dt;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }

    this.events = this.events.filter((ev) => ev.expiresAt > this.tick);
    if (this.tick >= this.nextEventAt && this.events.length < 2) {
      this.spawnRandomEvent();
      this.nextEventAt = this.tick + 11 + Math.random() * 8;
    }

    if (!this.residents.activeVip && this.vipsCatalog.length > 0 && this.tick >= this.nextVipAt) {
      this.summonAiVip(undefined, false);
      this.nextVipAt = this.tick + 46 + Math.random() * 20;
    }
  }

  private spawnRandomEvent(): void {
    const candidates: Array<{ floorId: UndergroundFloorId; kind: BunkerEventKind; x: number; y: number; label: string; rewardText: string }> = [];
    if (this.isFloorUnlocked("b1")) {
      candidates.push({ floorId: "b1", kind: "feed_coffee", x: ROOM_X + ROOM_W * 0.60, y: FLOOR_RECTS.b1.y + 150, label: "冰红茶提神", rewardText: "+2" });
    }
    if (this.isFloorUnlocked("b2")) {
      candidates.push({ floorId: "b2", kind: "steam_vent", x: ROOM_X + ROOM_W * 0.72, y: FLOOR_RECTS.b2.y + 165, label: "液冷泄压", rewardText: "+3" });
    }
    if (this.isFloorUnlocked("b3")) {
      candidates.push({ floorId: "b3", kind: "pet_cat", x: ROOM_X + ROOM_W * 0.88, y: FLOOR_RECTS.b3.y + 210, label: "安抚橘猫", rewardText: "+2" });
    }
    for (const deepId of ["b4", "b7", "b9"] as UndergroundFloorId[]) {
      if (this.isFloorUnlocked(deepId)) {
        candidates.push({ floorId: deepId, kind: "mine_crystal", x: ROOM_X + ROOM_W * 0.76, y: FLOOR_RECTS[deepId].y + 185, label: "采集晶石", rewardText: "+5" });
      }
    }
    const available = candidates.filter((c) => !this.events.some((e) => e.floorId === c.floorId));
    if (available.length === 0) return;
    const pick = available[Math.floor(Math.random() * available.length)];
    this.events.push({ id: this.nextEventId++, ...pick, expiresAt: this.tick + 22 });
  }

  private render(): void {
    const ctx = this.ctx;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const t = this.getTransform();

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#140e0a";
    ctx.fillRect(0, 0, t.cssW, t.cssH);

    if (!this.ready) {
      ctx.fillStyle = "#e8c484";
      ctx.font = "500 15px 'PingFang SC', 'Microsoft YaHei UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("正在载入 3A 模块化算力地堡...", t.cssW / 2, t.cssH / 2);
      ctx.restore();
      return;
    }

    ctx.translate(t.offsetX, t.offsetY);
    ctx.scale(t.scale, t.scale);

    const maxWorldY = this.maxVisibleWorldY();
    this.drawBedrockAndShaft(ctx, maxWorldY);
    this.drawSurfaceCanopy(ctx);

    for (const id of UNDERGROUND_FLOORS) {
      const r = FLOOR_RECTS[id];
      if (r.y > maxWorldY) break;
      this.drawModularFloor(ctx, id, r);
    }

    this.drawIndependentBrassElevator(ctx);
    this.drawParticles(ctx);
    this.drawEventBubbles(ctx);
    this.drawFloaters(ctx);

    ctx.restore();
  }

  private drawBedrockAndShaft(ctx: CanvasRenderingContext2D, maxWorldY: number): void {
    const bg = ctx.createLinearGradient(0, SURFACE_H, 0, maxWorldY);
    bg.addColorStop(0, "#291c13");
    bg.addColorStop(0.5, "#1d130e");
    bg.addColorStop(1, "#120c09");
    ctx.fillStyle = bg;
    ctx.fillRect(0, SURFACE_H, WORLD_W, maxWorldY - SURFACE_H + 140);

    ctx.fillStyle = "rgba(86, 56, 36, 0.22)";
    for (let y = SURFACE_H + 24; y < maxWorldY; y += 72) {
      ctx.fillRect(0, y, SHAFT_X - 4, 24);
      ctx.fillRect(ROOM_X + ROOM_W + 10, y + 18, WORLD_W - (ROOM_X + ROOM_W), 28);
    }

    const shaftImg = this.rooms.shaft;
    if (shaftImg) {
      for (let i = 0; i < UNDERGROUND_FLOORS.length; i += 1) {
        const y = SURFACE_H + i * FLOOR_STRIDE;
        if (y > maxWorldY) break;
        ctx.drawImage(shaftImg, SHAFT_X, y, SHAFT_W, FLOOR_STRIDE);
        // Dark interior recessed shaft edge shading so elevator feels physically deep inside steel well
        const edgeSh = ctx.createLinearGradient(SHAFT_X, 0, SHAFT_X + SHAFT_W, 0);
        edgeSh.addColorStop(0, "rgba(8, 4, 2, 0.55)");
        edgeSh.addColorStop(0.18, "rgba(0, 0, 0, 0)");
        edgeSh.addColorStop(0.82, "rgba(0, 0, 0, 0)");
        edgeSh.addColorStop(1, "rgba(8, 4, 2, 0.55)");
        ctx.fillStyle = edgeSh;
        ctx.fillRect(SHAFT_X, y, SHAFT_W, FLOOR_STRIDE);

        ctx.fillStyle = "#221913";
        ctx.fillRect(SHAFT_X - 4, y - GIRDER_H, SHAFT_W + 8, GIRDER_H);
        ctx.strokeStyle = "rgba(217, 164, 78, 0.45)";
        ctx.lineWidth = 1;
        ctx.strokeRect(SHAFT_X - 3, y - GIRDER_H + 1, SHAFT_W + 6, GIRDER_H - 2);
        ctx.fillStyle = "#e8bc68";
        ctx.font = "600 10px 'PingFang SC', 'Microsoft YaHei UI', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`B${i + 1}`, SHAFT_X + SHAFT_W / 2, y - GIRDER_H / 2 + 0.5);
      }
    } else {
      ctx.fillStyle = "#1a1410";
      ctx.fillRect(SHAFT_X, SURFACE_H, SHAFT_W, maxWorldY - SURFACE_H);
    }

    ctx.fillStyle = "#251c16";
    ctx.fillRect(SHAFT_X + SHAFT_W, SURFACE_H, ROOM_X - (SHAFT_X + SHAFT_W), maxWorldY - SURFACE_H);
    ctx.fillRect(ROOM_X + ROOM_W, SURFACE_H, 12, maxWorldY - SURFACE_H);
  }

  private drawSurfaceCanopy(ctx: CanvasRenderingContext2D): void {
    const surfImg = this.rooms.surface;
    if (surfImg) {
      ctx.drawImage(surfImg, 0, 0, WORLD_W, SURFACE_H);
    }
    // Preserve native UE5 "OH! 薅乐马" glowing roof sign and layer subtle live overclock light halo only
    const surfLv = this.getFloor("surface")?.level ?? 1;
    if (this.overclockMult >= 1.25 || surfLv >= 3) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const pulse = 0.14 + 0.08 * Math.sin(this.tick * 3.0);
      const sx = 1134;
      const sy = 52;
      const g = ctx.createRadialGradient(sx, sy, 12, sx, sy, 98);
      g.addColorStop(0, this.overclockMult >= 1.75 ? `rgba(92, 230, 255, ${pulse})` : `rgba(255, 214, 128, ${pulse})`);
      g.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, 98, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawModularFloor(ctx: CanvasRenderingContext2D, id: UndergroundFloorId, r: FloorRect): void {
    const floor = this.getFloor(id);
    const unlocked = floor ? floor.unlocked : id === "b1" || id === "b2";
    const level = floor?.level ?? 1;
    const theme: RoomKey = floor?.roomTheme ?? (id === "b1" ? "b1" : id === "b2" ? "b2" : id === "b3" ? "b3" : "deep");

    // 1. Structural riveted steel ceiling girder separating each stratum
    const girder = ctx.createLinearGradient(0, r.y - GIRDER_H, 0, r.y);
    girder.addColorStop(0, "#3a2d24");
    girder.addColorStop(0.5, "#231a14");
    girder.addColorStop(1, "#16100c");
    ctx.fillStyle = girder;
    ctx.fillRect(ROOM_X - 8, r.y - GIRDER_H, ROOM_W + 16, GIRDER_H);
    ctx.fillStyle = "rgba(217, 164, 78, 0.28)";
    for (let rx = ROOM_X + 18; rx < ROOM_X + ROOM_W; rx += 56) {
      ctx.beginPath();
      ctx.arc(rx, r.y - GIRDER_H / 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Native UE5 Lumen Pre-Lit Furnished Room Bay (ZERO floating furniture, ZERO distortion!)
    const roomImg = this.rooms[theme] ?? this.rooms.b1;
    if (roomImg) {
      ctx.drawImage(roomImg, r.x, r.y, r.w, r.h);
    }

    // Optional per-stratum depth atmosphere color tint (differentiates B5..B10 cleanly)
    if (floor?.tint) {
      ctx.fillStyle = floor.tint;
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }

    if (!unlocked && floor) {
      this.drawLockedBulkhead(ctx, r, floor);
      return;
    }

    // 3. Floor-native pure-light kinetic VFX & Lv.1 -> Lv.10 prestige radiance (pure additive light, ZERO stickers!)
    this.drawFloorKineticLighting(ctx, id, r, level, floor?.equippedChipIds.length ?? 0);

    // 4. Independent Living 3A Horse Crew patrolling this floor (true silhouette shadows + room-mood multiply lighting!)
    for (const res of this.residents.list) {
      if (res.phase !== "riding" && res.floorId === id) {
        this.residents.drawResident(ctx, res, this.tick);
      }
    }

    // 5. Active Official AI Squad VIP visiting this floor!
    if (this.residents.activeVip && this.residents.activeVip.floorId === id) {
      this.residents.drawActiveVip(ctx, this.tick);
    }

    // 6. Floor HUD plaque & selection frame
    this.drawFloorPlaque(ctx, r, floor);
  }

  private drawFloorKineticLighting(
    ctx: CanvasRenderingContext2D,
    id: UndergroundFloorId,
    r: FloorRect,
    level: number,
    chipCount: number,
  ): void {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // Level-driven volumetric lamp cones (brightens visibly from Lv.3 -> Lv.10)
    if (level >= 3) {
      const coneAlpha = level >= 8 ? 0.14 : level >= 5 ? 0.10 : 0.06;
      const lamps = id === "b1" ? [0.265, 0.50, 0.70, 0.90] : [0.20, 0.45, 0.72, 0.90];
      for (const pctX of lamps) {
        const lx = r.x + r.w * pctX;
        const g = ctx.createRadialGradient(lx, r.y + 52, 8, lx, r.y + 180, 175);
        g.addColorStop(0, `rgba(255, 218, 146, ${coneAlpha})`);
        g.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, r.y + 140, 175, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (id === "b1") {
      // Live CRT green terminal screen pulse on Bays 2, 3, 4
      [0.495, 0.690, 0.885].forEach((pctX, idx) => {
        const cx = r.x + r.w * pctX;
        const cy = r.y + r.h * 0.51;
        const glow = 0.12 + 0.07 * Math.sin(this.tick * (3.1 + idx * 0.7) + idx);
        const sg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 52);
        sg.addColorStop(0, `rgba(98, 255, 178, ${glow})`);
        sg.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.arc(cx, cy, 52, 0, Math.PI * 2);
        ctx.fill();
      });

      // Cow Boss interactive click golden burst halo
      if (this.tick < this.bossFlashUntil) {
        const bx = r.x + r.w * 0.27;
        const by = r.y + r.h * 0.52;
        const bg = ctx.createRadialGradient(bx, by, 10, bx, by, 105);
        bg.addColorStop(0, "rgba(255, 224, 120, 0.34)");
        bg.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(bx, by, 105, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === "b2" || id === "b5" || id === "b8") {
      // Real Token-synced blinking GPU rack LED matrices
      const rate = Math.min(14, 4 + Math.log10(Math.max(1000, this.totalTokens)) * 0.8 + level * 0.5);
      const ledStep = Math.floor(this.tick * rate);
      const rackXs = [0.215, 0.295, 0.405, 0.485, 0.565];
      rackXs.forEach((pctX, i) => {
        const rx = r.x + r.w * pctX;
        for (let row = 0; row < 6; row += 1) {
          if (((ledStep + i * 3 + row * 5) % 4) < 2) {
            ctx.fillStyle = (row + i) % 2 === 0 ? "rgba(88, 240, 255, 0.72)" : "rgba(255, 206, 98, 0.72)";
            ctx.fillRect(rx - 14 + (row % 3) * 11, r.y + 158 + row * 28, 6, 3);
          }
        }
      });

      // Pulsing liquid-cooling reactor tank glow
      for (const pctX of [0.825, 0.882]) {
        const tx = r.x + r.w * pctX;
        const ty = r.y + r.h * 0.59;
        const pulse = 0.14 + 0.08 * Math.sin(this.tick * 2.8 + pctX * 10);
        const tg = ctx.createRadialGradient(tx, ty, 6, tx, ty, 78);
        tg.addColorStop(0, id === "b8" ? `rgba(110, 255, 224, ${pulse})` : `rgba(82, 234, 255, ${pulse})`);
        tg.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.arc(tx, ty, 78, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === "b3" || id === "b6" || id === "b10") {
      // Shimmering glass capsule gacha globe glow
      const gx = r.x + r.w * 0.25;
      const gy = r.y + r.h * 0.52;
      const gp = 0.14 + 0.08 * Math.sin(this.tick * 3.0);
      const gg = ctx.createRadialGradient(gx, gy, 5, gx, gy, 62);
      gg.addColorStop(0, `rgba(255, 220, 150, ${gp})`);
      gg.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(gx, gy, 62, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Glowing deep bedrock crystal vein radiance (gold / amethyst / solar-magma)
      const clusters: Array<[number, number, number]> = [
        [0.705, 0.42, 74],
        [0.735, 0.71, 66],
        [0.825, 0.65, 78],
      ];
      clusters.forEach(([px, py, rad], idx) => {
        const cx = r.x + r.w * px;
        const cy = r.y + r.h * py;
        const p = 0.16 + 0.10 * Math.sin(this.tick * 2.6 + idx * 1.3);
        const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
        cg.addColorStop(
          0,
          id === "b7" ? `rgba(198, 120, 255, ${p})` : id === "b9" ? `rgba(255, 130, 72, ${p})` : `rgba(255, 214, 96, ${p})`,
        );
        cg.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.restore();

    // High-level prestige architectural conduits (Lv.6 cyan-gold, Lv.9+ golden overdrive)
    if (level >= 6) {
      const pulse = 0.50 + 0.25 * Math.sin(this.tick * 3.2 + r.y * 0.01);
      ctx.fillStyle = level >= 9 ? `rgba(255, 214, 102, ${pulse * 0.85})` : `rgba(92, 230, 255, ${pulse * 0.70})`;
      ctx.fillRect(r.x + 12, r.y + 2, r.w - 24, 2.5);
      ctx.fillRect(r.x + 12, r.y + r.h - 3.5, r.w - 24, 2.5);
    }

    // Active chip indicator dots on upper girder when floor boost chips are slotted
    if (chipCount > 0) {
      for (let c = 0; c < chipCount; c += 1) {
        const cx = r.x + r.w - 28 - c * 18;
        ctx.fillStyle = "#5ce6ff";
        ctx.beginPath();
        ctx.arc(cx, r.y + 44, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawLockedBulkhead(ctx: CanvasRenderingContext2D, r: FloorRect, floor: BunkerFloorState): void {
    const isHovered = this.hoveredFloor === floor.id;
    const g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    g.addColorStop(0, "rgba(22, 17, 14, 0.90)");
    g.addColorStop(0.5, "rgba(32, 24, 19, 0.93)");
    g.addColorStop(1, "rgba(18, 13, 10, 0.95)");
    ctx.fillStyle = g;
    ctx.fillRect(r.x, r.y, r.w, r.h);

    ctx.strokeStyle = "rgba(118, 90, 64, 0.25)";
    ctx.lineWidth = 1.4;
    for (let gx = r.x + 158; gx < r.x + r.w; gx += 158) {
      ctx.beginPath();
      ctx.moveTo(gx, r.y);
      ctx.lineTo(gx, r.y + r.h);
      ctx.stroke();
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, 8);
    ctx.rect(r.x, r.y + r.h - 8, r.w, 8);
    ctx.clip();
    ctx.fillStyle = "#241b14";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = "#c98f28";
    for (let sx = r.x - 24; sx < r.x + r.w + 24; sx += 28) {
      ctx.beginPath();
      ctx.moveTo(sx, r.y);
      ctx.lineTo(sx + 14, r.y);
      ctx.lineTo(sx + 6, r.y + 8);
      ctx.lineTo(sx - 8, r.y + 8);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx, r.y + r.h - 8);
      ctx.lineTo(sx + 14, r.y + r.h - 8);
      ctx.lineTo(sx + 6, r.y + r.h);
      ctx.lineTo(sx - 8, r.y + r.h);
      ctx.fill();
    }
    ctx.restore();

    const pw = 390;
    const ph = 70;
    const px = r.x + (r.w - pw) / 2;
    const py = r.y + (r.h - ph) / 2;
    ctx.fillStyle = isHovered ? "rgba(56, 40, 26, 0.96)" : "rgba(34, 25, 18, 0.95)";
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 10);
    ctx.fill();
    ctx.strokeStyle = isHovered ? "#f5ce7d" : "rgba(217, 164, 78, 0.72)";
    ctx.lineWidth = isHovered ? 2.2 : 1.5;
    ctx.stroke();

    this.drawLockGlyph(ctx, px + 32, py + ph / 2, "#e8bc68");

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#faecd0";
    ctx.font = "600 17px 'PingFang SC', 'Microsoft YaHei UI', sans-serif";
    ctx.fillText(`${floor.code} ${floor.name}`, px + 56, py + 25);
    ctx.fillStyle = "#d9c298";
    ctx.font = "400 13px 'PingFang SC', 'Microsoft YaHei UI', sans-serif";
    ctx.fillText(`点击开挖 ${floor.discountedUnlockCost} 积分  基础产出 +${floor.yieldPerLevel}/时`, px + 56, py + 48);
  }

  private drawFloorPlaque(ctx: CanvasRenderingContext2D, r: FloorRect, floor?: BunkerFloorState): void {
    if (!floor) return;
    const isSelected = this.selectedFloor === floor.id;
    const isHovered = this.hoveredFloor === floor.id;

    if (isSelected || isHovered) {
      ctx.strokeStyle = isSelected ? "#f5ce7d" : "rgba(245, 206, 125, 0.5)";
      ctx.lineWidth = isSelected ? 2.8 : 1.6;
      ctx.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
    }

    const t = this.getTransform();
    const viewLeftX = -t.offsetX / t.scale;
    const badgeX = Math.max(r.x + 12, Math.min(r.x + r.w - 220, viewLeftX + 10));

    const badge = `${floor.code} Lv.${floor.level} ${floor.tierName}`;
    ctx.font = "600 13px 'PingFang SC', 'Microsoft YaHei UI', sans-serif";
    const bw = ctx.measureText(badge).width + 22;
    ctx.fillStyle = "rgba(24, 17, 12, 0.86)";
    ctx.beginPath();
    ctx.roundRect(badgeX, r.y + 10, bw, 26, 6);
    ctx.fill();
    ctx.strokeStyle = isSelected ? "#f5ce7d" : "rgba(217, 164, 78, 0.65)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = "#faecd0";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(badge, badgeX + 11, r.y + 23.5);

    const status = floor.nextUpgradeCost !== null
      ? `产出 +${floor.effectiveYield}/时  升级 ${floor.nextUpgradeCost}`
      : `产出 +${floor.effectiveYield}/时  满级 Lv.${floor.maxLevel}`;
    const sw = ctx.measureText(status).width + 20;
    ctx.fillStyle = "rgba(24, 17, 12, 0.84)";
    ctx.beginPath();
    ctx.roundRect(r.x + r.w - sw - 14, r.y + 10, sw, 26, 6);
    ctx.fill();
    ctx.strokeStyle = floor.nextUpgradeCost !== null ? "rgba(217, 164, 78, 0.55)" : "rgba(92, 230, 255, 0.7)";
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = floor.nextUpgradeCost !== null ? "#ffe09a" : "#7eeeff";
    ctx.textAlign = "center";
    ctx.fillText(status, r.x + r.w - sw / 2 - 14, r.y + 23.5);
  }

  private drawIndependentBrassElevator(ctx: CanvasRenderingContext2D): void {
    const cx = SHAFT_X + SHAFT_W / 2;
    const cageH = 228;
    const cageW = 132;
    const cageTop = this.elevatorY - cageH / 2;

    ctx.save();
    ctx.strokeStyle = "rgba(214, 180, 122, 0.48)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - 22, SURFACE_H - 12);
    ctx.lineTo(cx - 22, cageTop + 14);
    ctx.moveTo(cx + 22, SURFACE_H - 12);
    ctx.lineTo(cx + 22, cageTop + 14);
    ctx.stroke();

    const glow = ctx.createRadialGradient(cx, this.elevatorY, 14, cx, this.elevatorY, 124);
    glow.addColorStop(0, "rgba(255, 212, 122, 0.30)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, this.elevatorY, 124, 0, Math.PI * 2);
    ctx.fill();

    // Recessed drop shadow behind cage inside steel shaft
    ctx.fillStyle = "rgba(6, 3, 1, 0.55)";
    ctx.fillRect(cx - cageW / 2 - 4, cageTop + 8, cageW + 8, cageH + 6);

    if (this.elevatorCageImg) {
      ctx.drawImage(this.elevatorCageImg, cx - cageW / 2, cageTop, cageW, cageH);
    }
    for (const r of this.residents.list) {
      if (r.phase === "riding") {
        ctx.save();
        ctx.globalAlpha = 0.92;
        this.residents.drawResident(ctx, { ...r, x: cx, y: cageTop + cageH - 22 }, this.tick);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private drawLockGlyph(ctx: CanvasRenderingContext2D, cx: number, cy: number, color: string): void {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.arc(cx, cy - 5, 5.5, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(cx - 8, cy - 4, 16, 12, 2.5);
    ctx.stroke();
    ctx.restore();
  }

  private drawEventGlyph(ctx: CanvasRenderingContext2D, kind: BunkerEventKind, cx: number, cy: number): void {
    ctx.save();
    ctx.strokeStyle = "#f5ce7d";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (kind === "steam_vent") {
      for (const ox of [-5, 0, 5]) {
        ctx.beginPath();
        ctx.moveTo(cx + ox, cy + 7);
        ctx.quadraticCurveTo(cx + ox - 2.5, cy, cx + ox, cy - 7);
        ctx.stroke();
      }
    } else if (kind === "feed_coffee") {
      ctx.beginPath();
      ctx.roundRect(cx - 7, cy - 4, 11, 10, 2);
      ctx.moveTo(cx + 4, cy - 2);
      ctx.arc(cx + 4, cy + 1, 3, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    } else if (kind === "mine_crystal") {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 9);
      ctx.lineTo(cx + 7, cy - 1);
      ctx.lineTo(cx, cy + 9);
      ctx.lineTo(cx - 7, cy - 1);
      ctx.closePath();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(cx - 7, cy + 1);
      ctx.lineTo(cx - 5, cy - 7);
      ctx.lineTo(cx - 1, cy - 3);
      ctx.lineTo(cx + 1, cy - 3);
      ctx.lineTo(cx + 5, cy - 7);
      ctx.lineTo(cx + 7, cy + 1);
      ctx.arc(cx, cy + 1, 7, 0, Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const p of this.particles) {
      const ratio = p.kind === "dust" ? 1 : Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = p.alpha * ratio;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawEventBubbles(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const ev of this.events) {
      const bob = Math.sin(this.tick * 4.8 + ev.id) * 4;
      const y = ev.y + bob;
      const pulseR = 28 + Math.sin(this.tick * 5.2) * 4;
      ctx.fillStyle = "rgba(245, 206, 125, 0.22)";
      ctx.beginPath();
      ctx.arc(ev.x, y, pulseR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(30, 21, 15, 0.94)";
      ctx.beginPath();
      ctx.arc(ev.x, y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f2c66d";
      ctx.lineWidth = 2.2;
      ctx.stroke();

      this.drawEventGlyph(ctx, ev.kind, ev.x, y);

      const cap = `${ev.label} ${ev.rewardText}`;
      ctx.font = "600 12px 'PingFang SC', 'Microsoft YaHei UI', sans-serif";
      const cw = ctx.measureText(cap).width + 16;
      ctx.fillStyle = "rgba(26, 18, 13, 0.94)";
      ctx.beginPath();
      ctx.roundRect(ev.x - cw / 2, y + 25, cw, 22, 6);
      ctx.fill();
      ctx.strokeStyle = "rgba(217, 164, 78, 0.72)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = "#faecd0";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(cap, ev.x, y + 36.5);
    }
    ctx.restore();
  }

  private drawFloaters(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life / f.maxLife));
      ctx.font = "600 17px 'PingFang SC', 'Microsoft YaHei UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#1c120a";
      ctx.fillText(f.text, f.x + 1.5, f.y + 1.5);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }
}
