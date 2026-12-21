import type { AiVipState, CrewMemberState, CrewSynergyState, UndergroundFloorId } from "./types";

export type RoomMood = "warm" | "cool" | "cavern";

const CELL_W = 160;
const CELL_H = 180;
const FOOT_RATIO = 171 / 180;
const DRAW_W = 132;
const DRAW_H = 148;

const VIP_CELL_W = 180;
const VIP_CELL_H = 200;
const VIP_FOOT_RATIO = 191 / 200;
const VIP_DRAW_W = 144;
const VIP_DRAW_H = 160;

export type ResidentPhase = "patrol" | "to_elevator" | "waiting_elevator" | "riding" | "exiting";

export interface BunkerResident {
  id: string;
  name: string;
  spriteRow: 0 | 1 | 2;
  stars: number;
  resonating: boolean;
  homeFloor: UndergroundFloorId | "";
  floorId: UndergroundFloorId;
  targetFloorId: UndergroundFloorId;
  x: number;
  y: number;
  targetX: number;
  facing: 1 | -1;
  speed: number;
  phase: ResidentPhase;
  pauseTimer: number;
  walkCycle: number;
}

export interface ActiveAiVip {
  vip: AiVipState;
  floorId: UndergroundFloorId;
  x: number;
  y: number;
  targetX: number;
  facing: 1 | -1;
  phase: "arriving" | "visiting" | "leaving";
  stayTimer: number;
  bobPhase: number;
  fromInvite: boolean;
}

interface BakedAtlasSet {
  lit: Record<RoomMood, HTMLCanvasElement>;
  shadow: HTMLCanvasElement;
}

const ROOM_MIN_X = 360;
const ROOM_MAX_X = 1275;
const ELEVATOR_DOOR_X = 296;
const ELEVATOR_CAB_X = 164;

export function moodForFloor(floorId: UndergroundFloorId): RoomMood {
  if (floorId === "b2" || floorId === "b5" || floorId === "b8") return "cool";
  if (floorId === "b4" || floorId === "b7" || floorId === "b9") return "cavern";
  return "warm";
}

function pickRoomX(avoidX?: number): number {
  const spots = [405, 560, 725, 895, 1065, 1215];
  const candidates = avoidX !== undefined ? spots.filter((sx) => Math.abs(sx - avoidX) > 120) : spots;
  const list = candidates.length > 0 ? candidates : spots;
  return list[Math.floor(Math.random() * list.length)] + (Math.random() - 0.5) * 38;
}

function bakeRoomMatchedAtlas(img: HTMLImageElement, cellH: number, mood: RoomMood): HTMLCanvasElement {
  const off = document.createElement("canvas");
  off.width = img.width;
  off.height = img.height;
  const octx = off.getContext("2d");
  if (!octx) return off;

  // 1. Base crisp sprite
  octx.drawImage(img, 0, 0);

  // 2. True photographic multiply color-temperature & exposure match (kills neutral studio cutout glow!)
  octx.globalCompositeOperation = "multiply";
  octx.fillStyle =
    mood === "cool"
      ? "#bfd5e2"
      : mood === "cavern"
        ? "#dfc096"
        : "#e3c39b";
  octx.fillRect(0, 0, off.width, off.height);

  // 3. Natural overhead ceiling-lamp falloff per sprite row (top illuminated, boots darkened toward floorboards)
  for (let rowY = 0; rowY < off.height; rowY += cellH) {
    const vg = octx.createLinearGradient(0, rowY, 0, rowY + cellH);
    vg.addColorStop(0, "#ffffff");
    vg.addColorStop(0.58, "#eedfd0");
    vg.addColorStop(0.86, "#b4987e");
    vg.addColorStop(1, "#7b604a");
    octx.fillStyle = vg;
    octx.fillRect(0, rowY, off.width, cellH);
  }

  // 4. Re-clip strictly to the original sprite alpha silhouette
  octx.globalCompositeOperation = "destination-in";
  octx.drawImage(img, 0, 0);

  // 5. Subtle overhead pendant-lamp rim sheen across the top 22% of head/shoulders
  octx.globalCompositeOperation = "source-atop";
  for (let rowY = 0; rowY < off.height; rowY += cellH) {
    const rim = octx.createLinearGradient(0, rowY, 0, rowY + cellH * 0.28);
    rim.addColorStop(0, mood === "cool" ? "rgba(186, 240, 255, 0.14)" : "rgba(255, 224, 158, 0.16)");
    rim.addColorStop(1, "rgba(0, 0, 0, 0)");
    octx.fillStyle = rim;
    octx.fillRect(0, rowY, off.width, cellH * 0.28);
  }

  octx.globalCompositeOperation = "source-over";
  return off;
}

function bakeShadowAtlas(img: HTMLImageElement): HTMLCanvasElement {
  const off = document.createElement("canvas");
  off.width = img.width;
  off.height = img.height;
  const octx = off.getContext("2d");
  if (!octx) return off;
  octx.drawImage(img, 0, 0);
  octx.globalCompositeOperation = "source-in";
  octx.fillStyle = "#080401";
  octx.fillRect(0, 0, off.width, off.height);
  octx.globalCompositeOperation = "source-over";
  return off;
}

function buildAtlasSet(img: HTMLImageElement, cellH: number): BakedAtlasSet {
  return {
    lit: {
      warm: bakeRoomMatchedAtlas(img, cellH, "warm"),
      cool: bakeRoomMatchedAtlas(img, cellH, "cool"),
      cavern: bakeRoomMatchedAtlas(img, cellH, "cavern"),
    },
    shadow: bakeShadowAtlas(img),
  };
}

export class BunkerResidentManager {
  readonly list: BunkerResident[] = [];
  activeVip: ActiveAiVip | null = null;
  private crewSet: BakedAtlasSet | null = null;
  private vipSet: BakedAtlasSet | null = null;

  setCrewAtlas(img: HTMLImageElement): void {
    this.crewSet = buildAtlasSet(img, CELL_H);
  }

  setVipAtlas(img: HTMLImageElement): void {
    this.vipSet = buildAtlasSet(img, VIP_CELL_H);
  }

  hasAtlases(): boolean {
    return this.crewSet !== null && this.vipSet !== null;
  }

  syncCrew(
    crew: CrewMemberState[],
    unlockedFloors: UndergroundFloorId[],
    floorBaselines: Record<UndergroundFloorId, number>,
  ): void {
    const valid: UndergroundFloorId[] = unlockedFloors.length > 0 ? unlockedFloors : ["b1"];
    const owned = crew.filter((c) => c.owned);
    const keepIds = new Set(owned.map((c) => c.id));

    for (let i = this.list.length - 1; i >= 0; i -= 1) {
      if (!keepIds.has(this.list[i].id)) this.list.splice(i, 1);
    }

    owned.forEach((member, idx) => {
      const existing = this.list.find((r) => r.id === member.id);
      const desiredFloor: UndergroundFloorId =
        member.assignedFloor && valid.includes(member.assignedFloor)
          ? member.assignedFloor
          : valid[idx % valid.length];

      if (!existing) {
        const x = pickRoomX();
        this.list.push({
          id: member.id,
          name: member.name,
          spriteRow: member.spriteRow,
          stars: member.stars,
          resonating: member.resonating,
          homeFloor: member.assignedFloor,
          floorId: desiredFloor,
          targetFloorId: desiredFloor,
          x,
          y: floorBaselines[desiredFloor],
          targetX: pickRoomX(x),
          facing: idx % 2 === 0 ? 1 : -1,
          speed: 62 + (idx % 3) * 10,
          phase: "patrol",
          pauseTimer: 0.4 + idx * 0.35,
          walkCycle: idx * 1.1,
        });
      } else {
        existing.stars = member.stars;
        existing.resonating = member.resonating;
        existing.homeFloor = member.assignedFloor;
        if (member.assignedFloor && valid.includes(member.assignedFloor) && existing.floorId !== member.assignedFloor && existing.phase === "patrol") {
          existing.targetFloorId = member.assignedFloor;
          existing.phase = "to_elevator";
          existing.targetX = ELEVATOR_DOOR_X;
        }
        if (!valid.includes(existing.floorId)) {
          existing.floorId = valid[0];
          existing.targetFloorId = valid[0];
          existing.y = floorBaselines[valid[0]];
          existing.phase = "patrol";
        }
      }
    });
  }

  spawnAiVip(
    vip: AiVipState,
    floorId: UndergroundFloorId,
    floorBaselines: Record<UndergroundFloorId, number>,
    fromInvite = false,
  ): void {
    this.activeVip = {
      vip,
      floorId,
      x: ELEVATOR_DOOR_X + 20,
      y: floorBaselines[floorId],
      targetX: 620 + Math.random() * 440,
      facing: 1,
      phase: "arriving",
      stayTimer: 26,
      bobPhase: 0,
      fromInvite,
    };
  }

  dismissVip(): void {
    if (this.activeVip) {
      this.activeVip.phase = "leaving";
      this.activeVip.targetX = ELEVATOR_DOOR_X;
    }
  }

  hitTestVip(wx: number, wy: number): ActiveAiVip | null {
    const v = this.activeVip;
    if (!v || v.phase === "leaving") return null;
    if (Math.abs(wx - v.x) <= 72 && wy >= v.y - 185 && wy <= v.y + 14) {
      return v;
    }
    return null;
  }

  update(
    dt: number,
    unlockedFloors: UndergroundFloorId[],
    elevatorY: number,
    floorElevatorYs: Record<UndergroundFloorId, number>,
    floorBaselines: Record<UndergroundFloorId, number>,
  ): { requestedFloor: UndergroundFloorId | null } {
    const valid = unlockedFloors.length > 0 ? unlockedFloors : (["b1"] as UndergroundFloorId[]);
    let requestedFloor: UndergroundFloorId | null = null;
    const someoneUsingElevator = this.list.find((r) => r.phase === "riding" || r.phase === "waiting_elevator");

    for (const r of this.list) {
      if (r.phase === "patrol") {
        if (r.pauseTimer > 0) {
          r.pauseTimer -= dt;
          continue;
        }
        const dx = r.targetX - r.x;
        if (Math.abs(dx) < 5) {
          r.pauseTimer = 1.8 + Math.random() * 2.5;
          const commuteChance = r.homeFloor ? 0.06 : 0.34;
          if (valid.length > 1 && !someoneUsingElevator && Math.random() < commuteChance) {
            const dest = r.homeFloor && valid.includes(r.homeFloor) && r.floorId !== r.homeFloor
              ? r.homeFloor
              : valid.filter((f) => f !== r.floorId)[Math.floor(Math.random() * (valid.length - 1))];
            if (dest) {
              r.targetFloorId = dest;
              r.phase = "to_elevator";
              r.targetX = ELEVATOR_DOOR_X;
            }
          } else {
            r.targetX = Math.max(ROOM_MIN_X, Math.min(ROOM_MAX_X, pickRoomX(r.x)));
          }
        } else {
          r.facing = dx > 0 ? 1 : -1;
          r.x += Math.sign(dx) * Math.min(Math.abs(dx), r.speed * dt);
          r.walkCycle += dt * 5.8;
        }
        r.y = floorBaselines[r.floorId];
      } else if (r.phase === "to_elevator") {
        const dx = ELEVATOR_DOOR_X - r.x;
        if (Math.abs(dx) < 5) {
          r.x = ELEVATOR_DOOR_X;
          r.facing = -1;
          r.phase = "waiting_elevator";
        } else {
          r.facing = dx > 0 ? 1 : -1;
          r.x += Math.sign(dx) * Math.min(Math.abs(dx), r.speed * 1.15 * dt);
          r.walkCycle += dt * 6.4;
        }
      } else if (r.phase === "waiting_elevator") {
        const waitY = floorElevatorYs[r.floorId];
        if (!requestedFloor) requestedFloor = r.floorId;
        if (Math.abs(elevatorY - waitY) < 12) {
          r.phase = "riding";
          r.x = ELEVATOR_CAB_X;
          r.y = elevatorY + 78;
        }
      } else if (r.phase === "riding") {
        const destY = floorElevatorYs[r.targetFloorId];
        requestedFloor = r.targetFloorId;
        r.x = ELEVATOR_CAB_X;
        r.y = elevatorY + 78;
        if (Math.abs(elevatorY - destY) < 12) {
          r.floorId = r.targetFloorId;
          r.y = floorBaselines[r.floorId];
          r.x = ELEVATOR_DOOR_X;
          r.facing = 1;
          r.targetX = pickRoomX(ELEVATOR_DOOR_X);
          r.phase = "exiting";
        }
      } else if (r.phase === "exiting") {
        const dx = 370 - r.x;
        if (Math.abs(dx) < 5) {
          r.phase = "patrol";
        } else {
          r.facing = 1;
          r.x += Math.min(dx, r.speed * dt);
          r.walkCycle += dt * 5.8;
        }
      }
    }

    if (this.activeVip) {
      const v = this.activeVip;
      v.bobPhase += dt * 4.4;
      v.y = floorBaselines[v.floorId];
      if (v.phase === "arriving") {
        const dx = v.targetX - v.x;
        if (Math.abs(dx) < 5) {
          v.phase = "visiting";
        } else {
          v.facing = dx > 0 ? 1 : -1;
          v.x += Math.sign(dx) * Math.min(Math.abs(dx), 84 * dt);
        }
      } else if (v.phase === "visiting") {
        v.stayTimer -= dt;
        if (v.stayTimer <= 0) {
          v.phase = "leaving";
          v.targetX = ELEVATOR_DOOR_X;
        }
      } else if (v.phase === "leaving") {
        const dx = ELEVATOR_DOOR_X - v.x;
        if (Math.abs(dx) < 6) {
          this.activeVip = null;
        } else {
          v.facing = -1;
          v.x += Math.sign(dx) * Math.min(Math.abs(dx), 92 * dt);
        }
      }
    }

    return { requestedFloor };
  }

  private drawGroundedSprite(
    ctx: CanvasRenderingContext2D,
    set: BakedAtlasSet,
    mood: RoomMood,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    dw: number,
    dh: number,
    footRatio: number,
    flipX: 1 | -1,
    breathY: number,
    bobY: number,
    onFloor: boolean,
  ): void {
    const litImg = set.lit[mood];

    if (onFloor) {
      // 1. Subtle floor specular reflection on polished oak / steel deck (instant UE5 grounding!)
      ctx.save();
      ctx.beginPath();
      ctx.rect(-dw * 0.65, -2, dw * 1.3, 28);
      ctx.clip();
      ctx.globalAlpha = mood === "cool" ? 0.16 : 0.11;
      ctx.scale(flipX, -0.24);
      ctx.drawImage(litImg, sx, sy, sw, sh, -dw * 0.5, -dh * footRatio, dw, dh);
      ctx.restore();

      // 2. TRUE silhouette-projected cast floor shadow (anchored directly beneath actual shoes/boots!)
      ctx.save();
      ctx.globalAlpha = 0.36;
      ctx.filter = "blur(3px)";
      ctx.transform(flipX * 1.04, 0, -0.16 * flipX, -0.18, 0, 1);
      ctx.drawImage(set.shadow, sx, sy, sw, sh, -dw * 0.5, -dh * footRatio, dw, dh);
      ctx.restore();

      // 3. Soft radial ambient-occlusion contact pool (zero harsh black saucer under raised walking stride!)
      const ao = ctx.createRadialGradient(0, 0, 2, 0, 0, dw * 0.32);
      ao.addColorStop(0, "rgba(5, 2, 0, 0.56)");
      ao.addColorStop(0.55, "rgba(8, 4, 2, 0.22)");
      ao.addColorStop(1, "rgba(8, 4, 2, 0)");
      ctx.fillStyle = ao;
      ctx.beginPath();
      ctx.ellipse(0, 0, dw * 0.32, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Room-mood multiply-lit 3A character sprite
    ctx.save();
    ctx.scale(flipX, breathY);
    ctx.translate(0, bobY);
    ctx.drawImage(litImg, sx, sy, sw, sh, -dw * 0.5, -dh * footRatio, dw, dh);
    ctx.restore();
  }

  drawResident(ctx: CanvasRenderingContext2D, r: BunkerResident, tick: number): void {
    if (!this.crewSet) return;
    const walking = (r.phase === "patrol" && r.pauseTimer <= 0) || r.phase === "to_elevator" || r.phase === "exiting";
    const frameCol = walking ? Math.floor(r.walkCycle) % 4 : 1;
    const sx = frameCol * CELL_W;
    const sy = r.spriteRow * CELL_H;
    const scale = r.phase === "riding" ? 0.76 : 1.0;
    const dw = DRAW_W * scale;
    const dh = DRAW_H * scale;
    const breathY = walking ? 1.0 : 1.0 + Math.sin(tick * 2.4 + r.x * 0.01) * 0.012;
    const bobY = walking ? -Math.abs(Math.sin(r.walkCycle * Math.PI * 0.5)) * 1.1 : 0;
    const mood = r.phase === "riding" ? "warm" : moodForFloor(r.floorId);

    ctx.save();
    ctx.translate(r.x, r.y);

    if (r.phase !== "riding" && r.resonating) {
      ctx.strokeStyle = "rgba(245, 206, 125, 0.34)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 1, 34, 8.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    this.drawGroundedSprite(
      ctx,
      this.crewSet,
      mood,
      sx,
      sy,
      CELL_W,
      CELL_H,
      dw,
      dh,
      FOOT_RATIO,
      r.facing,
      breathY,
      bobY,
      r.phase !== "riding",
    );

    if (r.phase !== "riding" && r.homeFloor) {
      const tag = `${r.name} ★${r.stars}`;
      ctx.font = "500 11px 'PingFang SC', 'Microsoft YaHei UI', sans-serif";
      const tw = ctx.measureText(tag).width + 14;
      ctx.fillStyle = "rgba(22, 15, 10, 0.80)";
      ctx.beginPath();
      ctx.roundRect(-tw / 2, -dh - 18, tw, 18, 5);
      ctx.fill();
      ctx.strokeStyle = r.resonating ? "rgba(245, 206, 125, 0.72)" : "rgba(217, 164, 78, 0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = r.resonating ? "#ffe296" : "#dfd0b4";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(tag, 0, -dh - 9);
    }

    ctx.restore();
  }

  drawActiveVip(ctx: CanvasRenderingContext2D, tick: number, isFavoriteModel = false): void {
    const v = this.activeVip;
    if (!v || !this.vipSet) return;

    const moving = v.phase !== "visiting";
    const bob = moving ? -Math.abs(Math.sin(v.bobPhase)) * 1.4 : Math.sin(tick * 2.6) * 0.8;
    const sx = v.vip.spriteIndex * VIP_CELL_W;
    const mood = moodForFloor(v.floorId);

    ctx.save();
    ctx.translate(v.x, v.y);

    // Pulsing VIP spotlight ring on floor (double golden halo when matched with player's top API model!)
    const pulse = 0.35 + 0.25 * Math.sin(tick * 4.5);
    ctx.strokeStyle = isFavoriteModel ? "#ffd866" : v.vip.accentColor;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = isFavoriteModel ? 2.8 : 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 1, 42, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (isFavoriteModel) {
      ctx.strokeStyle = v.vip.accentColor;
      ctx.globalAlpha = pulse * 0.72;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 1, 52, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    const flipX: 1 | -1 = v.phase === "visiting" ? 1 : v.facing;
    this.drawGroundedSprite(
      ctx,
      this.vipSet,
      mood,
      sx,
      0,
      VIP_CELL_W,
      VIP_CELL_H,
      VIP_DRAW_W,
      VIP_DRAW_H,
      VIP_FOOT_RATIO,
      flipX,
      1.0,
      bob,
      true,
    );

    if (v.phase !== "leaving") {
      const topY = -VIP_DRAW_H - 46 + Math.sin(tick * 3.2) * 2.5;
      const line1 = isFavoriteModel ? `主力模型共鸣  ${v.vip.name}` : `AI 天团来访  ${v.vip.name}`;
      const line2 = isFavoriteModel ? `点击接待 积分 +50% 双倍羁绊` : `点击接待领取奖励`;
      ctx.font = "600 12px 'PingFang SC', 'Microsoft YaHei UI', sans-serif";
      const w1 = ctx.measureText(line1).width;
      ctx.font = "500 11px 'PingFang SC', 'Microsoft YaHei UI', sans-serif";
      const w2 = ctx.measureText(line2).width;
      const bw = Math.max(w1, w2) + 28;
      const bh = 42;

      ctx.fillStyle = "rgba(22, 15, 10, 0.94)";
      ctx.beginPath();
      ctx.roundRect(-bw / 2, topY, bw, bh, 8);
      ctx.fill();
      ctx.strokeStyle = isFavoriteModel ? "#ffd866" : v.vip.accentColor;
      ctx.lineWidth = isFavoriteModel ? 2 : 1.6;
      ctx.stroke();

      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = isFavoriteModel ? "#ffe48f" : v.vip.accentColor;
      ctx.font = "600 12px 'PingFang SC', 'Microsoft YaHei UI', sans-serif";
      ctx.fillText(line1, 0, topY + 14);
      ctx.fillStyle = "#faecd0";
      ctx.font = "500 11px 'PingFang SC', 'Microsoft YaHei UI', sans-serif";
      ctx.fillText(line2, 0, topY + 30);
    }

    ctx.restore();
  }

  drawStandingAdvisor(ctx: CanvasRenderingContext2D, vip: AiVipState, baselineY: number, tick: number): void {
    if (!this.vipSet) return;
    const x = 672;
    const y = baselineY;
    const sx = vip.spriteIndex * VIP_CELL_W;
    const bob = Math.sin(tick * 2.3) * 0.7;

    ctx.save();
    ctx.translate(x, y);

    // Subtle royal-gold advisor floor aura
    ctx.strokeStyle = "rgba(245, 206, 125, 0.48)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 1, 38, 9, 0, 0, Math.PI * 2);
    ctx.stroke();

    this.drawGroundedSprite(
      ctx,
      this.vipSet,
      "warm",
      sx,
      0,
      VIP_CELL_W,
      VIP_CELL_H,
      VIP_DRAW_W * 0.92,
      VIP_DRAW_H * 0.92,
      VIP_FOOT_RATIO,
      1,
      1.0 + Math.sin(tick * 2.2) * 0.01,
      bob,
      true,
    );

    const tag = `首席顾问 ${vip.name}`;
    ctx.font = "600 11px 'PingFang SC', 'Microsoft YaHei UI', sans-serif";
    const tw = ctx.measureText(tag).width + 16;
    const ty = -VIP_DRAW_H * 0.92 - 20;
    ctx.fillStyle = "rgba(28, 19, 12, 0.92)";
    ctx.beginPath();
    ctx.roundRect(-tw / 2, ty, tw, 19, 5);
    ctx.fill();
    ctx.strokeStyle = vip.accentColor;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = "#ffe59c";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(tag, 0, ty + 10);

    ctx.restore();
  }

  drawSynergyBanter(
    ctx: CanvasRenderingContext2D,
    floorId: UndergroundFloorId,
    synergies: CrewSynergyState[],
    tick: number,
  ): void {
    const active = synergies.find((s) => s.active && s.activeFloor === floorId);
    if (!active) return;
    // Show banter bubble for 3.6s every 9s cycle
    const cycle = tick % 9.0;
    if (cycle > 3.6) return;
    const speakerIdx = Math.floor(tick / 9.0) % 2;
    const speakerId = active.crewIds[speakerIdx];
    const res = this.list.find((r) => r.id === speakerId && r.floorId === floorId && r.phase !== "riding");
    if (!res) return;

    const line = active.banter[speakerIdx];
    ctx.save();
    ctx.font = "500 11px 'PingFang SC', 'Microsoft YaHei UI', sans-serif";
    const bw = ctx.measureText(line).width + 18;
    const bx = res.x - bw / 2;
    const by = res.y - DRAW_H - 42;
    ctx.fillStyle = "rgba(32, 22, 15, 0.92)";
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, 20, 6);
    ctx.fill();
    ctx.strokeStyle = "rgba(92, 230, 255, 0.68)";
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = "#c8f7ff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(line, res.x, by + 10.5);
    ctx.restore();
  }
}
